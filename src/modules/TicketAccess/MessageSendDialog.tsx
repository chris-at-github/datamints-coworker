"use client";

import { RefreshCwIcon, SendIcon } from "lucide-react";
import type { ReactElement } from "react";
import { Alert } from "@/components/Alert/Alert";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { Field } from "@/components/Field";
import { Loading } from "@/components/Loading/Loading";
import type { MessageAttachment, MessageRecipient, StageAfterSending, StageOption } from "./access";
import { ChosenAttachmentList } from "./MessageAttachmentList";
import { MessagePreview, MessageRecipients, MessageStageChoice } from "./MessageFields";

export type MessageSendDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  message: string;
  recipients: MessageRecipient[] | null;
  recipientError: string;
  attachments: MessageAttachment[] | null;
  attachmentError: string;
  chosenIds: number[];
  currentStage: string;
  stageOptions: StageOption[] | null;
  stage: StageAfterSending;
  onStageChange: (stage: StageAfterSending) => void;
  // Recipients, attachments or stages are loading from Odoo.
  isLoading: boolean;
  isSending: boolean;
  // Sending is not possible, e.g. without recipients.
  isBlocked: boolean;
  error: string;
  onReload: () => void;
  onSend: () => void;
  // The "Send …" button of the composer.
  trigger: ReactElement;
};

// The confirmation before sending: the message as the customer gets it, with recipients,
// attachments and stage as they are in Odoo now.
export function MessageSendDialog({
  open,
  onOpenChange,
  message,
  recipients,
  recipientError,
  attachments,
  attachmentError,
  chosenIds,
  currentStage,
  stageOptions,
  stage,
  onStageChange,
  isLoading,
  isSending,
  isBlocked,
  error,
  onReload,
  onSend,
  trigger,
}: MessageSendDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Dialog.Trigger render={trigger} />
      <Dialog.Popup>
        <Dialog.Header>
          <Dialog.Title>Send the message to the customer?</Dialog.Title>
          <Dialog.Close />
        </Dialog.Header>
        <Dialog.Body>
          <Dialog.Main>
            <Field>
              <Field.Label nativeLabel={false} render={<span />}>
                Message
              </Field.Label>
              <MessagePreview message={message} isCompact />
            </Field>
          </Dialog.Main>
          <Dialog.Aside>
            {isLoading ? (
              <Loading>Loading recipients, attachments and stages from Odoo …</Loading>
            ) : (
              <>
                <Dialog.Toolbar>
                  <Button
                    variant="ghost"
                    size="small"
                    icon={RefreshCwIcon}
                    onClick={onReload}
                    data-tooltip="Reload recipients, attachments and stages from Odoo"
                    data-tooltip-position="bottom"
                    data-tooltip-align="end"
                  >
                    Reload
                  </Button>
                </Dialog.Toolbar>
                <MessageRecipients recipients={recipients} error={recipientError} isLoading={false} />
                <Field.Set legend="Attachments">
                  {attachmentError || attachments === null ? (
                    <Alert variant="error">{attachmentError}</Alert>
                  ) : (
                    <ChosenAttachmentList attachments={attachments} chosenIds={chosenIds} />
                  )}
                </Field.Set>
              </>
            )}
          </Dialog.Aside>
          {!isLoading && (
            <Dialog.Wide>
              <MessageStageChoice current={currentStage} options={stageOptions} value={stage} onChange={onStageChange} />
            </Dialog.Wide>
          )}
        </Dialog.Body>
        {error && (
          <Dialog.Error>
            <Alert variant="error">{error}</Alert>
          </Dialog.Error>
        )}
        <Dialog.Footer>
          <Button variant="primary" icon={SendIcon} isLoading={isSending} disabled={isBlocked || isLoading} onClick={onSend}>
            Send
          </Button>
        </Dialog.Footer>
      </Dialog.Popup>
    </Dialog>
  );
}
