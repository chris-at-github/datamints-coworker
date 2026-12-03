"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AlertDialog } from "@/components/AlertDialog";
import { Button } from "@/components/Button";
import { Field } from "@/components/Field";
import { ToggleGroup } from "@/components/ToggleGroup";
import { formatDateTime } from "@/lib/date";
import {
  type MessageAttachment,
  type MessageDraft,
  type MessageRecipient,
  STAGE_AFTER_SENDING_LABELS,
  type StageAfterSending,
  type StageOption,
} from "./access";
import { discardDraft, DraftRequestError, readAttachments, readRecipients, readStageChoice, saveDraft, sendDraft } from "./api";
import { checkMessage, messageToHtml } from "./message";
import { findMissingIds, MessageAttachmentList } from "./MessageAttachmentList";
import styles from "./MessageDraftPanel.module.css";

export type MessageDraftPanelProps = {
  accessId: string;
  draft: MessageDraft;
};

const errorText = (error: unknown) => (error instanceof Error ? error.message : "The request failed.");

// The email body as Odoo receives it; only rendered for a valid draft, so
// nothing the check refuses (e.g. a "javascript:" link) reaches the page.
function MessagePreview({ message }: { message: string }) {
  const problem = checkMessage(message);

  if (problem) {
    return <p className={styles["message-draft__error"]}>{problem}</p>;
  }

  return <div className={styles["message-draft__preview"]} dangerouslySetInnerHTML={{ __html: messageToHtml(message) }} />;
}

type RecipientListProps = {
  recipients: MessageRecipient[] | null;
  error: string;
  isLoading: boolean;
  onReload: () => void;
};

// Who gets the message as Odoo determines it; changed in Odoo, then reloaded.
function RecipientList({ recipients, error, isLoading, onReload }: RecipientListProps) {
  return (
    <div className={styles["message-draft__recipients"]}>
      {error ? (
        <p className={styles["message-draft__error"]} role="alert">
          {error}
        </p>
      ) : recipients === null ? (
        <p className={styles["message-draft__muted"]}>Loading recipients …</p>
      ) : recipients.length === 0 ? (
        <p className={styles["message-draft__error"]}>No recipients: the ticket has no followers besides you. Add them in Odoo.</p>
      ) : (
        <ul className={styles["message-draft__recipient-list"]}>
          {recipients.map((recipient) => (
            <li key={recipient.partnerId}>
              <span className={styles["message-draft__recipient-name"]}>{recipient.name}</span>{" "}
              {recipient.email ? `<${recipient.email}>` : <em>no email address</em>}
              {recipient.delivery === "inbox" && <span className={styles["message-draft__muted"]}> · Odoo inbox only</span>}
            </li>
          ))}
        </ul>
      )}
      <p className={styles["message-draft__muted"]}>
        Odoo sends to the ticket&apos;s followers; change them in Odoo, then{" "}
        <Button onClick={onReload} disabled={isLoading}>
          Reload
        </Button>
      </p>
    </div>
  );
}

type StageChoiceProps = {
  // The ticket's stage, the label of "unchanged"; empty if unknown.
  current: string;
  // Null while loading; the stages besides "unchanged" the ticket can go to.
  options: StageOption[] | null;
  value: StageAfterSending;
  onChange: (value: StageAfterSending) => void;
  labelId: string;
};

// Where the ticket goes after sending; only stages of its team or project.
function StageChoice({ current, options, value, onChange, labelId }: StageChoiceProps) {
  if (options === null) {
    return <p className={styles["message-draft__muted"]}>Loading stages …</p>;
  }

  const choices: StageOption[] = [{ value: "unchanged", label: current || STAGE_AFTER_SENDING_LABELS.unchanged }, ...options];

  // Pressing the chosen option again would clear it, so an empty value is ignored.
  return (
    <ToggleGroup
      aria-labelledby={labelId}
      className={styles["message-draft__stages"]}
      value={[value]}
      onValueChange={(next) => next[0] && onChange(next[0] as StageAfterSending)}
    >
      {choices.map((choice) => (
        <ToggleGroup.Item key={choice.value} value={choice.value}>
          {choice.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup>
  );
}

// Same ids regardless of their order.
const sameIds = (first: number[], second: number[]) =>
  first.length === second.length && first.every((id) => second.includes(id));

// The open customer message draft of a release: edit with preview, the
// attachments and recipients from Odoo, discard, and send after a
// confirmation that shows the preview, attachments and recipients again. Rendered with key={draft.draftedAt},
// so a draft Claude Code wrote again starts with its text.
export function MessageDraftPanel({ accessId, draft }: MessageDraftPanelProps) {
  const router = useRouter();
  const [message, setMessage] = useState(draft.message);
  const [savedMessage, setSavedMessage] = useState(draft.message);
  const [recipients, setRecipients] = useState<MessageRecipient[] | null>(null);
  const [recipientError, setRecipientError] = useState("");
  const [isLoadingRecipients, setIsLoadingRecipients] = useState(true);
  const [chosenIds, setChosenIds] = useState(draft.attachmentIds);
  const [savedChosenIds, setSavedChosenIds] = useState(draft.attachmentIds);
  const [attachments, setAttachments] = useState<MessageAttachment[] | null>(null);
  const [attachmentError, setAttachmentError] = useState("");
  const [isLoadingAttachments, setIsLoadingAttachments] = useState(true);
  const [chosenStage, setStage] = useState(draft.stageAfterSending);
  const [savedStage, setSavedStage] = useState(draft.stageAfterSending);
  const [stageOptions, setStageOptions] = useState<StageOption[] | null>(null);
  const [currentStage, setCurrentStage] = useState("");
  const [isLoadingStages, setIsLoadingStages] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  const [sendError, setSendError] = useState("");
  const [isSendOpen, setIsSendOpen] = useState(false);

  // Counts reloads; every change reads recipients and attachments from Odoo again.
  const [odooLoad, setOdooLoad] = useState(0);

  useEffect(() => {
    let isActive = true;

    async function load() {
      try {
        const loaded = await readRecipients(accessId);

        if (isActive) {
          setRecipients(loaded);
        }
      } catch (loadError) {
        if (isActive) {
          setRecipientError(errorText(loadError));
        }
      } finally {
        if (isActive) {
          setIsLoadingRecipients(false);
        }
      }
    }

    void load();

    return () => {
      isActive = false;
    };
  }, [accessId, odooLoad]);

  useEffect(() => {
    let isActive = true;

    async function load() {
      try {
        const loaded = await readAttachments(accessId);

        if (isActive) {
          setAttachments(loaded);
        }
      } catch (loadError) {
        if (isActive) {
          setAttachmentError(errorText(loadError));
        }
      } finally {
        if (isActive) {
          setIsLoadingAttachments(false);
        }
      }
    }

    void load();

    return () => {
      isActive = false;
    };
  }, [accessId, odooLoad]);

  // Read with every reload, e.g. when the send dialog opens; the previous
  // options stay visible meanwhile. An error leaves only "unchanged".
  useEffect(() => {
    let isActive = true;

    readStageChoice(accessId)
      .then((choice) => {
        if (isActive) {
          setStageOptions(choice.options);
          setCurrentStage(choice.current);
        }
      })
      .catch(() => isActive && setStageOptions([]))
      .finally(() => isActive && setIsLoadingStages(false));

    return () => {
      isActive = false;
    };
  }, [accessId, odooLoad]);

  function reloadFromOdoo() {
    setIsLoadingRecipients(true);
    setRecipientError("");
    setIsLoadingAttachments(true);
    setAttachmentError("");
    setIsLoadingStages(true);
    setOdooLoad((count) => count + 1);
  }

  const problem = checkMessage(message);
  // A stage no longer offered (e.g. now the current one) counts as
  // "unchanged", so the choice never moves to another stage.
  const isStageOffered = (value: StageAfterSending) => stageOptions?.some((option) => option.value === value) ?? false;
  const stage = stageOptions !== null && !isStageOffered(chosenStage) ? "unchanged" : chosenStage;
  const isDirty = message !== savedMessage || !sameIds(chosenIds, savedChosenIds) || stage !== savedStage;
  const choices = { attachmentIds: chosenIds, stageAfterSending: stage };
  // Chosen files gone from Odoo block sending until they are removed.
  const hasMissingAttachments = findMissingIds(chosenIds, attachments).length > 0;
  const isLoadingOdoo = isLoadingRecipients || isLoadingAttachments || isLoadingStages;

  async function run(action: () => Promise<void>) {
    setIsBusy(true);
    setError("");

    try {
      await action();
    } catch (actionError) {
      setError(errorText(actionError));
    } finally {
      setIsBusy(false);
    }
  }

  const save = () =>
    run(async () => {
      const saved = await saveDraft(accessId, message, choices);

      setSavedMessage(saved.message);
      setSavedChosenIds(saved.attachmentIds);
      setSavedStage(saved.stageAfterSending);
    });

  const discard = () =>
    run(async () => {
      await discardDraft(accessId);
      router.refresh();
    });

  function openSend(open: boolean) {
    setIsSendOpen(open);
    setSendError("");

    // The dialog always shows recipients and attachments as they are now.
    if (open) {
      reloadFromOdoo();
    }
  }

  async function send() {
    if (!recipients) {
      return;
    }

    setIsBusy(true);
    setSendError("");

    try {
      await sendDraft(accessId, message, choices, recipients);
      setIsSendOpen(false);
      router.refresh();
    } catch (sendFailure) {
      // Odoo's recipients or attachments changed: show the new state for a
      // new confirmation.
      if (sendFailure instanceof DraftRequestError && sendFailure.recipients) {
        setRecipients(sendFailure.recipients);
      }

      if (sendFailure instanceof DraftRequestError && sendFailure.attachments) {
        setAttachments(sendFailure.attachments);
      }

      setSendError(errorText(sendFailure));
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className={styles["message-draft"]}>
      <p className={styles["message-draft__muted"]}>
        Written by Claude Code on {formatDateTime(draft.draftedAt)}. A new draft from Claude Code replaces this one, also
        your changes.
      </p>
      <div className={styles["message-draft__columns"]}>
        <Field>
          <Field.Label>Message (Markdown: paragraphs, lists, bold, links)</Field.Label>
          <Field.Control
            render={<textarea rows={12} />}
            value={message}
            onChange={(event) => setMessage(event.currentTarget.value)}
          />
        </Field>
        <div className={styles["message-draft__column"]}>
          <span className={styles["message-draft__label"]}>Preview</span>
          <MessagePreview message={message} />
        </div>
      </div>
      <div className={styles["message-draft__column"]}>
        <span className={styles["message-draft__label"]}>Attachments</span>
        <MessageAttachmentList
          attachments={attachments}
          error={attachmentError}
          isLoading={isLoadingOdoo}
          chosenIds={chosenIds}
          onChosenChange={setChosenIds}
          onReload={reloadFromOdoo}
        />
      </div>
      <div className={styles["message-draft__column"]}>
        <span id={`stage-${accessId}`} className={styles["message-draft__label"]}>
          Stage after sending
        </span>
        <StageChoice current={currentStage} options={stageOptions} value={stage} onChange={setStage} labelId={`stage-${accessId}`} />
      </div>
      <div className={styles["message-draft__column"]}>
        <span className={styles["message-draft__label"]}>Recipients</span>
        <RecipientList
          recipients={recipients}
          error={recipientError}
          isLoading={isLoadingOdoo}
          onReload={reloadFromOdoo}
        />
      </div>
      <Button.Group>
        <Button onClick={() => void save()} disabled={isBusy || !isDirty || problem !== null}>
          Save
        </Button>
        <AlertDialog open={isSendOpen} onOpenChange={openSend}>
          <AlertDialog.Trigger disabled={isBusy || problem !== null}>Send …</AlertDialog.Trigger>
          <AlertDialog.Popup className={styles["message-draft__dialog"]}>
            <AlertDialog.Title>Send the message to the customer?</AlertDialog.Title>
            <AlertDialog.Description>
              Odoo emails it to these recipients and shows it in the ticket, visible to the customer.
            </AlertDialog.Description>
            <MessagePreview message={message} />
            <span className={styles["message-draft__label"]}>Attachments</span>
            <MessageAttachmentList
              attachments={attachments}
              error={attachmentError}
              isLoading={isLoadingOdoo}
              chosenIds={chosenIds}
              onReload={reloadFromOdoo}
            />
            <span id={`stage-dialog-${accessId}`} className={styles["message-draft__label"]}>
              Stage after sending
            </span>
            <StageChoice current={currentStage} options={stageOptions} value={stage} onChange={setStage} labelId={`stage-dialog-${accessId}`} />
            <span className={styles["message-draft__label"]}>Recipients</span>
            <RecipientList
              recipients={recipients}
              error={recipientError}
              isLoading={isLoadingOdoo}
              onReload={reloadFromOdoo}
            />
            {sendError && (
              <p className={styles["message-draft__error"]} role="alert">
                {sendError}
              </p>
            )}
            <Button.Group>
              <AlertDialog.Close>Cancel</AlertDialog.Close>
              <Button
                onClick={() => void send()}
                disabled={
                  isBusy ||
                  isLoadingOdoo ||
                  !recipients ||
                  recipients.length === 0 ||
                  attachments === null ||
                  hasMissingAttachments ||
                  problem !== null
                }
              >
                Send
              </Button>
            </Button.Group>
          </AlertDialog.Popup>
        </AlertDialog>
        <AlertDialog>
          <AlertDialog.Trigger disabled={isBusy}>Discard</AlertDialog.Trigger>
          <AlertDialog.Popup>
            <AlertDialog.Title>Discard the draft?</AlertDialog.Title>
            <AlertDialog.Description>The draft is deleted; nothing is sent.</AlertDialog.Description>
            <Button.Group>
              <AlertDialog.Close>Cancel</AlertDialog.Close>
              <AlertDialog.Close onClick={() => void discard()}>Discard</AlertDialog.Close>
            </Button.Group>
          </AlertDialog.Popup>
        </AlertDialog>
      </Button.Group>
      {error && (
        <p className={styles["message-draft__error"]} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
