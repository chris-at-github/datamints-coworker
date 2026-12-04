"use client";

import { RefreshCwIcon, SendIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ActionBar, ActionBarNote, ActionBarSpacer } from "@/components/ActionBar/ActionBar";
import { Alert } from "@/components/Alert/Alert";
import { AlertDialog } from "@/components/AlertDialog";
import { Button } from "@/components/Button";
import { Composer, ComposerColumns, ComposerGroup, ComposerHeader, ComposerToolbar } from "@/components/Composer/Composer";
import { Field } from "@/components/Field";
import { Panel } from "@/components/Panel/Panel";
import { Section, SectionHeading } from "@/components/Section/Section";
import { useToast } from "@/components/Toast/Toast";
import type { MessageAttachment, MessageDraft, MessageRecipient, StageAfterSending, StageOption } from "./access";
import { discardDraft, DraftRequestError, readAttachments, readRecipients, readStageChoice, saveDraft, sendDraft } from "./api";
import { checkMessage } from "./message";
import { findMissingIds, MessageAttachmentList } from "./MessageAttachmentList";
import { MessagePreview, MessageRecipients, MessageStageChoice } from "./MessageFields";
import { MessageSendDialog } from "./MessageSendDialog";

export type MessageDraftPanelProps = {
  accessId: string;
  draft: MessageDraft;
};

const errorText = (error: unknown) => (error instanceof Error ? error.message : "The request failed.");

// Same ids regardless of their order.
const sameIds = (first: number[], second: number[]) =>
  first.length === second.length && first.every((id) => second.includes(id));

// The open customer message draft of a release: edit with preview, the
// attachments, recipients and stages from Odoo, discard, and send after a
// confirmation that shows them again. Rendered with key={draft.draftedAt},
// so a draft Claude Code wrote again starts with its text.
export function MessageDraftPanel({ accessId, draft }: MessageDraftPanelProps) {
  const router = useRouter();
  const { showToast } = useToast();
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
  // What keeps the draft from being sent, shown next to the buttons.
  const blockers = [
    problem !== null && "fix the message format",
    recipients?.length === 0 && "add recipients in Odoo",
    hasMissingAttachments && "remove the missing file",
    isLoadingOdoo && "wait until loading finished",
  ].filter(Boolean);
  const note = blockers.length > 0 ? `To send: ${blockers.join(", ")}.` : isDirty ? "Unsaved changes" : "";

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
      showToast({ title: "Draft saved", description: "Nothing was sent." });
    });

  const discard = () =>
    run(async () => {
      await discardDraft(accessId);
      showToast({ title: "Draft discarded", description: "Nothing was sent.", icon: Trash2Icon });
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
      showToast({
        title: "Message sent",
        description: `Odoo emails it to ${recipients.length} ${recipients.length === 1 ? "recipient" : "recipients"}.`,
        icon: SendIcon,
      });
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
    <Section aria-labelledby={`message-${accessId}`}>
      <Panel>
        <ComposerHeader>
          <SectionHeading id={`message-${accessId}`}>Customer message</SectionHeading>
        </ComposerHeader>
        <Composer>
          <ComposerColumns>
            <Field invalid={problem !== null}>
              <Field.Label>Message</Field.Label>
              <Field.Textarea
                rows={12}
                value={message}
                onChange={(event) => setMessage(event.currentTarget.value)}
                aria-describedby={`preview-${accessId}`}
              />
            </Field>
            <Field>
              <Field.Label nativeLabel={false} render={<span />}>
                Preview
              </Field.Label>
              <MessagePreview message={message} id={`preview-${accessId}`} />
            </Field>
          </ComposerColumns>
          <ComposerGroup>
            <ComposerToolbar>
              <Button
                variant="ghost"
                size="small"
                icon={RefreshCwIcon}
                onClick={reloadFromOdoo}
                disabled={isLoadingOdoo}
                data-tooltip="Reload recipients, attachments and stages from Odoo"
                data-tooltip-align="end"
              >
                Reload
              </Button>
            </ComposerToolbar>
            <ComposerColumns>
              <MessageRecipients recipients={recipients} error={recipientError} isLoading={isLoadingRecipients} />
              <Field.Set legend="Attachments">
                <MessageAttachmentList
                  attachments={attachments}
                  error={attachmentError}
                  isLoading={isLoadingAttachments}
                  chosenIds={chosenIds}
                  onChosenChange={setChosenIds}
                />
              </Field.Set>
            </ComposerColumns>
          </ComposerGroup>
          <ComposerGroup>
            <MessageStageChoice current={currentStage} options={stageOptions} value={stage} onChange={setStage} />
          </ComposerGroup>
          <ActionBar>
            <MessageSendDialog
              open={isSendOpen}
              onOpenChange={openSend}
              message={message}
              recipients={recipients}
              recipientError={recipientError}
              attachments={attachments}
              attachmentError={attachmentError}
              chosenIds={chosenIds}
              currentStage={currentStage}
              stageOptions={stageOptions}
              stage={stage}
              onStageChange={setStage}
              isLoading={isLoadingOdoo}
              isSending={isBusy}
              isBlocked={!recipients || recipients.length === 0 || attachments === null || hasMissingAttachments || problem !== null}
              error={sendError}
              onReload={reloadFromOdoo}
              onSend={() => void send()}
              trigger={
                <Button variant="primary" icon={SendIcon} disabled={isBusy || problem !== null}>
                  Send …
                </Button>
              }
            />
            <Button onClick={() => void save()} disabled={isBusy || !isDirty || problem !== null}>
              Save
            </Button>
            <ActionBarNote>{note}</ActionBarNote>
            <ActionBarSpacer />
            <AlertDialog>
              <AlertDialog.Trigger render={<Button variant="ghost" icon={Trash2Icon} />} disabled={isBusy}>
                Discard
              </AlertDialog.Trigger>
              <AlertDialog.Popup>
                <AlertDialog.Header>
                  <AlertDialog.Title>Discard the draft?</AlertDialog.Title>
                  <AlertDialog.Description>The draft is deleted; nothing is sent.</AlertDialog.Description>
                  <AlertDialog.Close />
                </AlertDialog.Header>
                <AlertDialog.Footer>
                  <AlertDialog.Close render={<Button variant="danger" icon={Trash2Icon} />} onClick={() => void discard()}>
                    Discard
                  </AlertDialog.Close>
                </AlertDialog.Footer>
              </AlertDialog.Popup>
            </AlertDialog>
          </ActionBar>
          {error && <Alert variant="error">{error}</Alert>}
        </Composer>
      </Panel>
    </Section>
  );
}
