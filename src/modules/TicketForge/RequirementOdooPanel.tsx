"use client";

import { UnlinkIcon, UploadIcon } from "lucide-react";
import { useId, useState } from "react";
import { ActionBar, ActionBarNote, ActionBarSpacer } from "@/components/ActionBar/ActionBar";
import { Alert } from "@/components/Alert/Alert";
import { AlertDialog } from "@/components/AlertDialog";
import { Button } from "@/components/Button";
import { CardList, CardListItem } from "@/components/CardList/CardList";
import { CheckboxField } from "@/components/Checkbox/Checkbox";
import { Composer, ComposerColumns, ComposerHeader } from "@/components/Composer/Composer";
import { Field } from "@/components/Field";
import { ListRow } from "@/components/ListRow/ListRow";
import { Panel } from "@/components/Panel/Panel";
import { Section, SectionHeading } from "@/components/Section/Section";
import { Segmented } from "@/components/Segmented/Segmented";
import { Ticket } from "@/components/Ticket/Ticket";
import { TicketNumber } from "@/components/Ticket/TicketNumber";
import { Time } from "@/components/Time/Time";
import { ticketTypeAbbreviation } from "@/components/TicketBadge/TicketBadge";
import { useToast } from "@/components/Toast/Toast";
import type { TicketGroupRow } from "@/modules/TicketPicker/tickets";
import type { Ticket as OdooTicket } from "@/modules/Timesheet/entries";
import { useTicketUrl } from "@/modules/Timesheet/TicketLinks";
import { checkTransfer, setTransferTarget, type TransferField, transferRequirement, unlinkTicket } from "./api";
import { type Decisions, RequirementDecisionDialog } from "./RequirementDecisionDialog";
import { stateOf } from "./requirement-groups";
import type { Requirement } from "./requirements";
import { GroupSelect, TicketChoice } from "./RequirementTargetSelect";

const FIELD_LABELS: Record<TransferField, string> = {
  description: "Description",
  internalDescription: "Internal description",
};

type TargetMode = "new" | "existing";

const TARGET_OPTIONS: { value: TargetMode; label: string }[] = [
  { value: "new", label: "New ticket" },
  { value: "existing", label: "Existing ticket" },
];

const ticketName = (ticket: Pick<OdooTicket, "type" | "number">) => `${ticketTypeAbbreviation(ticket.type)} ${ticket.number}`;

// The ticket a transfer wrote to, as a card; fixed until unlinked.
type LinkedTicketProps = {
  ticket: OdooTicket;
  isChanged: boolean;
  transferredAt: string | null;
};

function LinkedTicket({ ticket, isChanged, transferredAt }: LinkedTicketProps) {
  const url = useTicketUrl(ticket);

  return (
    <Field>
      <Field.Label nativeLabel={false} render={<span />}>
        Linked ticket
      </Field.Label>
      <CardList>
        <CardListItem>
          <ListRow
            main={
              <Ticket
                type={ticket.type}
                title={ticket.title}
                titleLang="de"
                number={<TicketNumber number={ticket.number} href={url ?? undefined} label={`Open ${ticketName(ticket)} in Odoo (new tab)`} />}
                project={ticket.context || undefined}
                activity={
                  <>
                    {isChanged ? "Changed since the transfer of" : "Transferred"}
                    {transferredAt && (
                      <>
                        {" "}
                        <Time isoString={transferredAt} format="relative" />
                      </>
                    )}
                  </>
                }
                size="default"
              />
            }
          />
        </CardListItem>
      </CardList>
    </Field>
  );
}

export type RequirementOdooPanelProps = {
  requirement: Requirement;
  // Disables the actions while the AI works on the fields.
  isBusy: boolean;
  onChange: (requirement: Requirement) => void;
  waitForSaves: () => Promise<void>;
};

// Target of the transfer, the transfer itself and its state. The transfer runs
// right away; only content in Odoo that would be overwritten asks first.
export function RequirementOdooPanel({ requirement, isBusy, onChange, waitForSaves }: RequirementOdooPanelProps) {
  const { targetGroup, ticket } = requirement;
  const headingId = useId();
  const targetLabelId = useId();
  const [mode, setMode] = useState<TargetMode>(ticket && !targetGroup ? "existing" : "new");
  const [includeOriginal, setIncludeOriginal] = useState(requirement.transferred?.includeOriginal ?? true);
  const [releaseTicket, setReleaseTicket] = useState(requirement.releaseTicket);
  const [conflicts, setConflicts] = useState<TransferField[]>([]);
  const [isTransferring, setIsTransferring] = useState(false);
  const [message, setMessage] = useState("");
  const { showToast } = useToast();
  const isTransferred = requirement.transferred !== null;
  const isLinked = isTransferred && ticket !== null;
  const isDisabled = isBusy || isTransferring;
  // Only a ticket created by this requirement can be released with the transfer.
  const canRelease = isTransferred ? requirement.createdTicket : targetGroup !== null || (mode === "new" && !ticket);
  const blocker = isLinked
    ? ""
    : mode === "new" && !targetGroup
      ? "Choose a team or a project first"
      : mode === "existing" && (!ticket || targetGroup)
        ? "Choose a ticket first"
        : targetGroup && !requirement.title.trim()
          ? "A new ticket needs a title"
          : "";
  const isChanged = stateOf(requirement) === "changed";
  const hint =
    isLinked || mode === "existing"
      ? "Writes description and internal description. The title in Odoo stays."
      : `Creates the ticket with title, description and internal description.${targetGroup?.type === "helpdesk" ? " The customer gets no email." : ""}`;

  async function run(action: () => Promise<Requirement>, errorMessage: string, successToast = "") {
    setMessage("");

    try {
      onChange(await action());

      if (successToast) {
        showToast({ title: successToast });
      }
    } catch (error) {
      console.error(error);
      setMessage(error instanceof Error ? error.message : errorMessage);
    }
  }

  function handleGroup(group: TicketGroupRow) {
    void run(() => setTransferTarget(requirement.id, { group }), "The team or project could not be set.");
  }

  function handleTicket(selected: OdooTicket | null) {
    void run(() => setTransferTarget(requirement.id, selected && { ticketId: selected.id }), "The ticket could not be set.");
  }

  async function transfer(decisions: Decisions) {
    const {
      requirement: transferred,
      skipped,
      releaseError,
    } = await transferRequirement(requirement.id, { includeOriginal, releaseTicket: canRelease && releaseTicket, decisions });
    const linked = transferred.ticket;
    const notes = [
      skipped.length > 0 && `Kept as in Odoo: ${skipped.map((field) => FIELD_LABELS[field]).join(", ")}`,
      !requirement.ticketReleased && transferred.ticketReleased && "Claude Code has access in Ticket Access",
    ].filter(Boolean);

    onChange(transferred);
    showToast({
      title: linked ? `Transferred to ${ticketName(linked)}` : "Transferred to Odoo",
      description: notes.length > 0 ? `${notes.join(". ")}.` : undefined,
    });
    // The transfer is done, so a failed release only shows as an error in the panel.
    setMessage(releaseError ?? "");
  }

  // Wraps a transfer step: busy state, and the error stays visible in the panel.
  async function runTransfer(step: () => Promise<void>) {
    setIsTransferring(true);
    setMessage("");

    try {
      await step();
    } catch (error) {
      console.error(error);
      setMessage(error instanceof Error ? error.message : "The transfer failed.");
    } finally {
      setIsTransferring(false);
    }
  }

  // Odoo is read first; fields changed there need a decision, otherwise the
  // transfer runs without a dialog.
  function handleTransfer() {
    void runTransfer(async () => {
      await waitForSaves();
      const check = await checkTransfer(requirement.id);
      const changed = (Object.keys(check) as TransferField[]).filter((field) => check[field] === "changed");

      if (changed.length > 0) {
        setConflicts(changed);
      } else {
        await transfer({});
      }
    });
  }

  function handleDecisions(decisions: Decisions) {
    setConflicts([]);
    void runTransfer(() => transfer(decisions));
  }

  const error = message || requirement.transferError;

  return (
    <Section aria-labelledby={headingId}>
      <Panel>
        <ComposerHeader>
          <SectionHeading id={headingId}>Transfer to Odoo</SectionHeading>
        </ComposerHeader>
        <Composer>
          <ComposerColumns>
            <div>
              {isLinked ? (
                <LinkedTicket ticket={ticket} isChanged={isChanged} transferredAt={requirement.transferredAt} />
              ) : (
                <>
                  <Field.Set legend="Target">
                    <Segmented aria-label="Target" options={TARGET_OPTIONS} value={mode} onValueChange={setMode} disabled={isDisabled} />
                  </Field.Set>
                  <Field>
                    <Field.Label nativeLabel={false} render={<span id={targetLabelId} />}>
                      {mode === "new" ? "Team or project" : "Ticket"}
                    </Field.Label>
                    {mode === "new" ? (
                      <GroupSelect group={targetGroup} onChoose={handleGroup} labelId={targetLabelId} disabled={isDisabled} />
                    ) : (
                      <TicketChoice
                        ticket={targetGroup ? null : ticket}
                        onChoose={handleTicket}
                        labelId={targetLabelId}
                        disabled={isDisabled}
                      />
                    )}
                  </Field>
                </>
              )}
            </div>
            <Field.Set legend="Options">
              <Field.SetHint>{hint}</Field.SetHint>
              <CheckboxField checked={includeOriginal} onCheckedChange={setIncludeOriginal} disabled={isDisabled}>
                Include original as &bdquo;Anforderung durch Kunden&ldquo;
              </CheckboxField>
              {canRelease && (
                // An existing release shows as checked; it is not revoked from here.
                <CheckboxField
                  checked={releaseTicket || requirement.ticketReleased}
                  onCheckedChange={setReleaseTicket}
                  disabled={isDisabled || requirement.ticketReleased}
                >
                  Grant Claude Code access in Ticket Access
                </CheckboxField>
              )}
              {canRelease && requirement.ticketReleased && (
                <Field.SetHint>The ticket is already released for Claude Code.</Field.SetHint>
              )}
            </Field.Set>
          </ComposerColumns>
          {error && <Alert variant="error">{error}</Alert>}
          <ActionBar>
            <Button
              variant="primary"
              icon={UploadIcon}
              isLoading={isTransferring}
              disabled={isDisabled || blocker !== ""}
              onClick={handleTransfer}
              aria-describedby={`${headingId}-note`}
            >
              {isTransferring ? "Transferring …" : isTransferred ? "Transfer again" : "Transfer to Odoo"}
            </Button>
            <ActionBarNote id={`${headingId}-note`}>{blocker || (isChanged ? "Changed since the transfer" : "")}</ActionBarNote>
            <ActionBarSpacer />
            {isTransferred && (
              <AlertDialog>
                <AlertDialog.Trigger render={<Button variant="ghost" icon={UnlinkIcon} />} disabled={isDisabled}>
                  Unlink Odoo ticket
                </AlertDialog.Trigger>
                <AlertDialog.Popup>
                  <AlertDialog.Header>
                    <AlertDialog.Title>Unlink the Odoo ticket?</AlertDialog.Title>
                    <AlertDialog.Description>
                      You can then transfer to another target. The ticket in Odoo stays as it is.
                    </AlertDialog.Description>
                    <AlertDialog.Close />
                  </AlertDialog.Header>
                  <AlertDialog.Footer>
                    <AlertDialog.Close>Cancel</AlertDialog.Close>
                    <AlertDialog.Close
                      render={<Button variant="danger" icon={UnlinkIcon} />}
                      onClick={() => void run(() => unlinkTicket(requirement.id), "Unlinking failed.", "Odoo ticket unlinked")}
                    >
                      Unlink
                    </AlertDialog.Close>
                  </AlertDialog.Footer>
                </AlertDialog.Popup>
              </AlertDialog>
            )}
          </ActionBar>
        </Composer>
      </Panel>
      {/* Mounted per conflict, so the decisions start empty every time. */}
      {conflicts.length > 0 && (
        <RequirementDecisionDialog
          fields={conflicts}
          ticketName={ticket ? ticketName(ticket) : "Odoo"}
          onCancel={() => setConflicts([])}
          onConfirm={handleDecisions}
        />
      )}
    </Section>
  );
}
