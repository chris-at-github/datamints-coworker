"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AlertDialog } from "@/components/AlertDialog";
import { Button } from "@/components/Button";
import { Field } from "@/components/Field";
import { formatDateTime } from "@/lib/date";
import type { MessageDraft, MessageRecipient } from "./access";
import { discardDraft, DraftRequestError, readRecipients, saveDraft, sendDraft } from "./api";
import { checkMessage, messageToHtml } from "./message";
import styles from "./MessageDraftPanel.module.css";
import { notifyAccessChanged } from "./usePendingAccessCount";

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

// The open customer message draft of a release: edit with preview, the
// recipients from Odoo, discard, and send after a confirmation that shows
// the preview and the recipients again. Rendered with key={draft.draftedAt},
// so a draft Claude Code wrote again starts with its text.
export function MessageDraftPanel({ accessId, draft }: MessageDraftPanelProps) {
  const router = useRouter();
  const [message, setMessage] = useState(draft.message);
  const [savedMessage, setSavedMessage] = useState(draft.message);
  const [recipients, setRecipients] = useState<MessageRecipient[] | null>(null);
  const [recipientError, setRecipientError] = useState("");
  const [isLoadingRecipients, setIsLoadingRecipients] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  const [sendError, setSendError] = useState("");
  const [isSendOpen, setIsSendOpen] = useState(false);

  // Counts reloads; every change reads the recipients from Odoo again.
  const [recipientLoad, setRecipientLoad] = useState(0);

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
  }, [accessId, recipientLoad]);

  function reloadRecipients() {
    setIsLoadingRecipients(true);
    setRecipientError("");
    setRecipientLoad((count) => count + 1);
  }

  const problem = checkMessage(message);
  const isDirty = message !== savedMessage;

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
      const saved = await saveDraft(accessId, message);

      setSavedMessage(saved.message);
    });

  const discard = () =>
    run(async () => {
      await discardDraft(accessId);
      router.refresh();
      notifyAccessChanged();
    });

  function openSend(open: boolean) {
    setIsSendOpen(open);
    setSendError("");

    // The dialog always shows the recipients as they are now.
    if (open) {
      reloadRecipients();
    }
  }

  async function send() {
    if (!recipients) {
      return;
    }

    setIsBusy(true);
    setSendError("");

    try {
      await sendDraft(accessId, message, recipients);
      setIsSendOpen(false);
      router.refresh();
      notifyAccessChanged();
    } catch (sendFailure) {
      // Odoo's recipients changed: show the new list for a new confirmation.
      if (sendFailure instanceof DraftRequestError && sendFailure.recipients) {
        setRecipients(sendFailure.recipients);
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
        <span className={styles["message-draft__label"]}>Recipients</span>
        <RecipientList
          recipients={recipients}
          error={recipientError}
          isLoading={isLoadingRecipients}
          onReload={reloadRecipients}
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
            <RecipientList
              recipients={recipients}
              error={recipientError}
              isLoading={isLoadingRecipients}
              onReload={reloadRecipients}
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
                disabled={isBusy || isLoadingRecipients || !recipients || recipients.length === 0 || problem !== null}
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
