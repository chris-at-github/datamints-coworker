"use client";

import { ArchiveIcon, ArchiveRestoreIcon, BotIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import { Alert } from "@/components/Alert/Alert";
import { BackLink } from "@/components/BackLink/BackLink";
import { Button } from "@/components/Button";
import { CheckboxField } from "@/components/Checkbox/Checkbox";
import { Composer, ComposerHeader } from "@/components/Composer/Composer";
import { DetailHeader } from "@/components/DetailHeader/DetailHeader";
import { EmailPreview } from "@/components/EmailPreview/EmailPreview";
import { Field, fieldToggleClassName } from "@/components/Field";
import { Icon } from "@/components/Icon/Icon";
import { MetaList, MetaListItem } from "@/components/MetaList/MetaList";
import { Panel } from "@/components/Panel/Panel";
import { Section, SectionHeading } from "@/components/Section/Section";
import { Segmented } from "@/components/Segmented/Segmented";
import { Status } from "@/components/Status/Status";
import { Ticket } from "@/components/Ticket/Ticket";
import { TicketNumber } from "@/components/Ticket/TicketNumber";
import { ticketTypeAbbreviation } from "@/components/TicketBadge/TicketBadge";
import { useToast } from "@/components/Toast/Toast";
import { formatDateTime } from "@/lib/date";
import { usePendingSaves } from "@/lib/use-pending-saves";
import { useTicketUrl } from "@/modules/Timesheet/TicketLinks";
import { descriptionToPreviewHtml } from "./description-preview";
import { prepareRequirement, undoPreparation, updateRequirement } from "./api";
import { RequirementAiPanel } from "./RequirementAiPanel";
import { RequirementOdooPanel } from "./RequirementOdooPanel";
import { type RequirementState, stateOf } from "./requirement-groups";
import { getDisplayTitle, type Requirement, SOURCE_LABELS, UNTITLED } from "./requirements";

const STATE_LABELS: Record<RequirementState, string> = {
  draft: "Draft",
  prepared: "Prepared",
  changed: "Changed since the transfer",
  error: "Transfer failed",
  transferred: "Transferred",
};

type TextField = "title" | "description" | "internalDescription";

const FIELD_LABELS: Record<TextField, string> = {
  title: "Title",
  description: "Description",
  internalDescription: "Internal description",
};

const LIST_URL = "/ticket-forge";

type DescriptionView = "edit" | "preview";

const DESCRIPTION_VIEWS: { value: DescriptionView; label: string }[] = [
  { value: "edit", label: "Edit" },
  { value: "preview", label: "Preview" },
];

// What runs while the AI panel waits; null when nothing runs.
type AiRun = "prepare" | "refine" | "undo" | null;

const AI_RUN_TOASTS: Record<Exclude<AiRun, null>, string> = {
  prepare: "Requirement prepared",
  refine: "Requirement refined",
  undo: "Version before the AI change restored",
};

export type RequirementEditorProps = {
  requirement: Requirement;
  // Starts the preparation right away, after creating with "Prepare with AI".
  autoPrepare?: boolean;
};

// Edit page of a requirement: every field saves itself when it is left.
export function RequirementEditor({ requirement: initialRequirement, autoPrepare = false }: RequirementEditorProps) {
  const router = useRouter();
  const [requirement, setRequirement] = useState(initialRequirement);
  // The values the server has, to skip saving an unchanged field.
  const savedRef = useRef(initialRequirement);
  // A failed save; the message of a failed AI run.
  const [error, setError] = useState("");
  const [aiError, setAiError] = useState("");
  const [isOriginalShown, setIsOriginalShown] = useState(false);
  const [descriptionView, setDescriptionView] = useState<DescriptionView>("edit");
  const ticketHeadingId = useId();
  const originalId = useId();
  const ticketUrl = useTicketUrl(requirement.ticket);
  const [aiRun, setAiRun] = useState<AiRun>(null);
  const hasAutoPreparedRef = useRef(false);
  const { trackSave, waitForSaves, navigateAfterSaves } = usePendingSaves();
  const { showToast } = useToast();

  function handleChange(field: TextField, value: string) {
    setRequirement((current) => ({ ...current, [field]: value }));
  }

  function handleBlur(field: TextField) {
    const value = requirement[field];

    if (value === savedRef.current[field]) {
      return;
    }

    trackSave(save({ [field]: value }, `${FIELD_LABELS[field]} could not be saved.`));
  }

  // Takes the server's answer only for the saved fields and the dates, so text
  // typed in another field meanwhile is kept.
  async function save(changes: Partial<Requirement>, errorMessage: string): Promise<void> {
    setError("");

    try {
      const saved = await updateRequirement(requirement.id, changes);
      const savedChanges = Object.fromEntries(Object.keys(changes).map((key) => [key, saved[key as keyof Requirement]]));

      savedRef.current = { ...savedRef.current, ...savedChanges, updatedAt: saved.updatedAt };
      setRequirement((current) => ({ ...current, ...savedChanges, updatedAt: saved.updatedAt }));
    } catch (saveError) {
      setError(errorMessage);
      throw saveError;
    }
  }

  // Archiving offers "Undo"; its restore needs no toast of its own.
  function handleArchived(archived: boolean, isUndo = false) {
    const title = getDisplayTitle(requirement);
    const saving = save({ archived }, archived ? "The requirement could not be archived." : "The requirement could not be restored.");

    trackSave(saving);
    saving.then(
      () =>
        !isUndo &&
        showToast(
          archived
            ? { title: `„${title}“ archived`, action: { children: "Undo", onClick: () => handleArchived(false, true) } }
            : { title: `„${title}“ restored` },
        ),
      // trackSave logs the error, the page shows it.
      () => undefined,
    );
  }

  // The AI reads the requirement on the server, so running saves finish first.
  // The fields are read-only meanwhile, so the answer replaces all of them.
  async function runAi(run: Exclude<AiRun, null>, action: () => Promise<Requirement>): Promise<boolean> {
    setAiRun(run);
    setAiError("");

    try {
      await waitForSaves();
      const result = await action();

      savedRef.current = result;
      setRequirement(result);
      showToast({ title: AI_RUN_TOASTS[run] });

      return true;
    } catch (runError) {
      console.error(runError);
      setAiError(runError instanceof Error ? runError.message : "The AI request failed.");

      return false;
    } finally {
      setAiRun(null);
    }
  }

  function handlePrepare() {
    return runAi("prepare", () => prepareRequirement(requirement.id));
  }

  function handleRefine(instruction: string) {
    return runAi("refine", () => prepareRequirement(requirement.id, instruction));
  }

  function handleUndo() {
    return runAi("undo", () => undoPreparation(requirement.id));
  }

  // The parameter leaves the URL first, so a reload does not start it again.
  // An effect event always sees the current functions without being a dependency.
  const startAutoPrepare = useEffectEvent(() => {
    router.replace(`${LIST_URL}/${requirement.id}`);
    void handlePrepare();
  });

  // The ref keeps the double effect of React's strict mode from running it twice.
  useEffect(() => {
    if (autoPrepare && !hasAutoPreparedRef.current) {
      hasAutoPreparedRef.current = true;
      startAutoPrepare();
    }
  }, [autoPrepare]);

  // Answers of the Odoo panel replace the whole requirement, like an AI run.
  function handleOdooChange(changed: Requirement) {
    savedRef.current = changed;
    setRequirement(changed);
  }

  const isRunning = aiRun !== null;
  const state = stateOf(requirement);
  const isLinked = requirement.transferred !== null && requirement.ticket !== null;

  return (
    <>
      <DetailHeader
        back={
          <BackLink href={LIST_URL} onClick={(event) => void navigateAfterSaves(event, LIST_URL)}>
            Back to the list
          </BackLink>
        }
        ticket={
          <Ticket
            type={isLinked ? requirement.ticket!.type : undefined}
            title={getDisplayTitle(requirement)}
            titleLang="de"
            titleAs="h1"
            size="large"
            number={
              isLinked && (
                <TicketNumber
                  number={requirement.ticket!.number}
                  href={ticketUrl ?? undefined}
                  label={`Open ${ticketTypeAbbreviation(requirement.ticket!.type)} ${requirement.ticket!.number} in Odoo (new tab)`}
                />
              )
            }
            project={isLinked ? requirement.ticket!.context || undefined : undefined}
          />
        }
        actions={
          requirement.archived ? (
            <Button icon={ArchiveRestoreIcon} onClick={() => handleArchived(false)}>
              Restore
            </Button>
          ) : (
            <Button icon={ArchiveIcon} onClick={() => handleArchived(true)}>
              Archive
            </Button>
          )
        }
      >
        {error && <Alert variant="error">{error}</Alert>}
      </DetailHeader>
      <MetaList>
        <MetaListItem term="Status">
          <Status state={state === "transferred" ? "active" : "pending"}>{STATE_LABELS[state]}</Status>
        </MetaListItem>
        <MetaListItem term="Source">
          {requirement.source === "claude-code" && <Icon icon={BotIcon} />}
          {SOURCE_LABELS[requirement.source]}
        </MetaListItem>
        <MetaListItem term="Last change">{formatDateTime(requirement.updatedAt)}</MetaListItem>
        {requirement.archived && <MetaListItem term="Archive">Archived</MetaListItem>}
      </MetaList>
      <RequirementAiPanel
        requirement={requirement}
        run={aiRun}
        error={aiError}
        onPrepare={handlePrepare}
        onRefine={handleRefine}
        onUndo={handleUndo}
      />
      <Section aria-labelledby={ticketHeadingId}>
        <Panel>
          <ComposerHeader>
            <SectionHeading id={ticketHeadingId}>Ticket</SectionHeading>
          </ComposerHeader>
          <Composer>
            <Field>
              <Field.Label>{FIELD_LABELS.title}</Field.Label>
              <Field.Control
                lang="de"
                placeholder={UNTITLED}
                autoComplete="off"
                readOnly={isRunning}
                value={requirement.title}
                onChange={(event) => handleChange("title", event.currentTarget.value)}
                onBlur={() => handleBlur("title")}
              />
            </Field>
            <Field>
              <Field.Header>
                <Field.Label>{FIELD_LABELS.description}</Field.Label>
                <Field.Tools>
                  <Segmented
                    size="small"
                    aria-label="Description view"
                    options={DESCRIPTION_VIEWS}
                    value={descriptionView}
                    onValueChange={setDescriptionView}
                  />
                </Field.Tools>
              </Field.Header>
              {descriptionView === "preview" ? (
                <EmailPreview
                  bodyLang="de"
                  tabIndex={0}
                  aria-label="Description preview"
                  html={requirement.description.trim() ? descriptionToPreviewHtml(requirement.description) : "<p>Empty</p>"}
                />
              ) : (
                <Field.Textarea
                  lang="de"
                  readOnly={isRunning}
                  value={requirement.description}
                  onChange={(event) => handleChange("description", event.currentTarget.value)}
                  onBlur={() => handleBlur("description")}
                />
              )}
              <CheckboxField
                className={fieldToggleClassName}
                checked={isOriginalShown}
                onCheckedChange={setIsOriginalShown}
                aria-controls={originalId}
                aria-expanded={isOriginalShown}
              >
                Show original
              </CheckboxField>
              {isOriginalShown && (
                <EmailPreview id={originalId} isCompact isPlain bodyLang="de" tabIndex={0} aria-label="Original">
                  {requirement.rawText}
                </EmailPreview>
              )}
            </Field>
            <Field>
              <Field.Label>{FIELD_LABELS.internalDescription}</Field.Label>
              <Field.Textarea
                isCompact
                rows={4}
                lang="de"
                placeholder="Hints for the team"
                readOnly={isRunning}
                value={requirement.internalDescription}
                onChange={(event) => handleChange("internalDescription", event.currentTarget.value)}
                onBlur={() => handleBlur("internalDescription")}
              />
            </Field>
          </Composer>
        </Panel>
      </Section>
      <RequirementOdooPanel
        requirement={requirement}
        isBusy={isRunning}
        onChange={handleOdooChange}
        waitForSaves={waitForSaves}
      />
    </>
  );
}
