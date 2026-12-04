import {
  ArrowRightIcon,
  BanIcon,
  BotIcon,
  CheckIcon,
  CircleAlertIcon,
  DownloadIcon,
  ExternalLinkIcon,
  InfoIcon,
  SendIcon,
} from "lucide-react";
import { Suspense } from "react";
import { Collapsible } from "@/components/Collapsible/Collapsible";
import { DataTable, DataTableApp, DataTableCell, DataTableHead, Result } from "@/components/DataTable/DataTable";
import { EmptyState } from "@/components/EmptyState/EmptyState";
import { Icon, type IconComponent } from "@/components/Icon/Icon";
import { Live } from "@/components/Live/Live";
import { MetaList, MetaListItem } from "@/components/MetaList/MetaList";
import { Section } from "@/components/Section/Section";
import { Status } from "@/components/Status/Status";
import type { TicketUrlTemplates } from "@/lib/odoo";
import {
  ACCESS_STATUS_LABELS,
  type AccessLogEntry,
  MESSAGE_SENT_TOOL,
  type MessageDraft,
  RELEASE_GRANTED_TOOL,
  RELEASE_REVOKED_TOOL,
  STAGE_CHANGED_TOOL,
  type TicketAccess,
} from "./access";
import { isLive } from "./access-groups";
import { AccessDetailHeader } from "./AccessDetailHeader";
import { AccessOdooStage } from "./AccessOdooStage";
import { AccessTicketCell } from "./AccessTicketCell";
import { AccessTime } from "./AccessTime";
import { MessageDraftPanel } from "./MessageDraftPanel";

export type TicketAccessDetailProps = {
  access: TicketAccess;
  // Latest call first.
  log: AccessLogEntry[];
  // The open customer message draft; null without one.
  draft: MessageDraft | null;
  ticketUrlTemplates: TicketUrlTemplates;
  // A pending request for a ticket whose release was revoked before.
  isAskedAgain: boolean;
  // Links into Odoo per model with an "{id}" placeholder; no link without one.
  recordUrlTemplates?: Partial<Record<string, string>>;
};

// Text and screen reader label of the link per model; files are downloads.
const RECORD_LINKS: Record<string, { label: string; describe: (id: number) => string }> = {
  "mail.message": { label: "Note", describe: (id) => `Open note ${id} in Odoo (new tab)` },
  "project.task": { label: "Task", describe: (id) => `Open task ${id} in Odoo (new tab)` },
  "ir.attachment": { label: "File", describe: (id) => `Download file ${id}` },
};

// Icons of the entries the app writes itself; MCP tools show their name as code.
const APP_TOOL_ICONS: Record<string, IconComponent> = {
  [MESSAGE_SENT_TOOL]: SendIcon,
  [STAGE_CHANGED_TOOL]: ArrowRightIcon,
  [RELEASE_GRANTED_TOOL]: CheckIcon,
  [RELEASE_REVOKED_TOOL]: BanIcon,
};

function ToolName({ tool }: { tool: string }) {
  if (tool.startsWith("ticket_access_")) {
    return <code>{tool}</code>;
  }

  return <DataTableApp icon={APP_TOOL_ICONS[tool] ?? InfoIcon}>{tool}</DataTableApp>;
}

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

  const href = template.replaceAll("{id}", String(entry.odooRecordId));

  if (entry.odooModel === "ir.attachment") {
    return (
      <a href={href} aria-label={link.describe(entry.odooRecordId)}>
        <Icon icon={DownloadIcon} />
        {link.label} {entry.odooRecordId}
      </a>
    );
  }

  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={link.describe(entry.odooRecordId)}>
      {link.label} {entry.odooRecordId}
      <Icon icon={ExternalLinkIcon} />
    </a>
  );
}

function AccessLog({ log, recordUrlTemplates }: Pick<TicketAccessDetailProps, "log" | "recordUrlTemplates">) {
  return (
    <Section aria-label="Log">
      <Collapsible summary="Log" count={log.length}>
        {log.length === 0 ? (
          <EmptyState icon={BotIcon}>Claude Code has not used this release yet.</EmptyState>
        ) : (
          <DataTable>
            <thead>
              <tr>
                <DataTableHead>Time</DataTableHead>
                <DataTableHead>Tool</DataTableHead>
                <DataTableHead>Result</DataTableHead>
                <DataTableHead>Created in Odoo</DataTableHead>
                <DataTableHead isWide>Details</DataTableHead>
              </tr>
            </thead>
            <tbody>
              {log.map((entry) => (
                <tr key={entry.id}>
                  <DataTableCell label="Time" isNowrap>
                    <AccessTime isoString={entry.createdAt} format="day" />
                  </DataTableCell>
                  <DataTableCell label="Tool">
                    <ToolName tool={entry.tool} />
                  </DataTableCell>
                  <DataTableCell label="Result">
                    {entry.ok ? (
                      <Result icon={CheckIcon}>OK</Result>
                    ) : (
                      <Result icon={CircleAlertIcon} isFailed>
                        Failed
                      </Result>
                    )}
                  </DataTableCell>
                  <DataTableCell label="Created in Odoo" isEmpty={!entry.odooRecordId}>
                    <CreatedRecord entry={entry} recordUrlTemplates={recordUrlTemplates} />
                  </DataTableCell>
                  <DataTableCell label="Details" isError={!entry.ok} isEmpty={!entry.error && !entry.detail}>
                    {entry.error || entry.detail || "–"}
                  </DataTableCell>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </Collapsible>
    </Section>
  );
}

// One release: head with actions, key facts, the customer message draft and the log of its MCP calls.
export function TicketAccessDetail({ access, log, draft, ticketUrlTemplates, isAskedAgain, recordUrlTemplates }: TicketAccessDetailProps) {
  // A request revoked before it was granted counts as rejected.
  const closedLabel = access.grantedAt ? "Revoked" : "Rejected";

  return (
    <>
      <AccessDetailHeader access={access} ticket={<AccessTicketCell access={access} templates={ticketUrlTemplates} size="large" isAskedAgain={isAskedAgain} />} />
      <MetaList>
        <MetaListItem term="Status">
          {access.status === "revoked" ? closedLabel : <Status state={access.status}>{ACCESS_STATUS_LABELS[access.status]}</Status>}
        </MetaListItem>
        {access.status === "active" && access.ticket && (
          <MetaListItem term="Stage in Odoo">
            <Suspense fallback="…">
              <AccessOdooStage ticket={access.ticket} />
            </Suspense>
          </MetaListItem>
        )}
        {access.status === "revoked" && access.revokedAt && (
          <MetaListItem term={closedLabel}>
            <AccessTime isoString={access.revokedAt} format="day" />
          </MetaListItem>
        )}
        <MetaListItem term="Last communication">
          {access.lastActivityAt ? (
            <>
              {access.status === "active" && isLive(access.lastActivityAt) && <Live />}
              <AccessTime isoString={access.lastActivityAt} format="day" />
            </>
          ) : (
            "–"
          )}
        </MetaListItem>
      </MetaList>
      {draft && access.status === "active" && <MessageDraftPanel key={draft.draftedAt} accessId={access.id} draft={draft} />}
      <AccessLog log={log} recordUrlTemplates={recordUrlTemplates} />
    </>
  );
}
