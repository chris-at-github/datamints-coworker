"use client";

import { PaperclipIcon } from "lucide-react";
import { Alert } from "@/components/Alert/Alert";
import { Field } from "@/components/Field";
import { FileList, FileListItem } from "@/components/FileList/FileList";
import { Loading } from "@/components/Loading/Loading";
import { formatDayDateTime } from "@/lib/date";
import { ATTACHMENT_WARNING_BYTES, formatFileSize, type MessageAttachment } from "./access";

// The chosen ids that are not attachments of the ticket anymore.
export function findMissingIds(chosenIds: number[], attachments: MessageAttachment[] | null): number[] {
  return attachments ? chosenIds.filter((id) => !attachments.some((attachment) => attachment.id === id)) : [];
}

export type MessageAttachmentListProps = {
  // Null before the first load.
  attachments: MessageAttachment[] | null;
  error: string;
  isLoading: boolean;
  chosenIds: number[];
  onChosenChange: (chosenIds: number[]) => void;
};

// The ticket's attachments to send with the customer message, a checkbox per file. Files with
// the same name differ by date; chosen files gone from Odoo are listed so they can be removed.
export function MessageAttachmentList({ attachments, error, isLoading, chosenIds, onChosenChange }: MessageAttachmentListProps) {
  if (isLoading) {
    return <Loading>Loading attachments …</Loading>;
  }

  if (error || attachments === null) {
    return <Alert variant="error">{error}</Alert>;
  }

  const missingIds = findMissingIds(chosenIds, attachments);
  const totalBytes = attachments
    .filter((attachment) => chosenIds.includes(attachment.id))
    .reduce((sum, attachment) => sum + attachment.size, 0);

  function toggle(id: number, isChosen: boolean) {
    onChosenChange(isChosen ? [...chosenIds, id] : chosenIds.filter((chosenId) => chosenId !== id));
  }

  return (
    <>
      {attachments.length > 0 || missingIds.length > 0 ? (
        <FileList>
          {attachments.map((attachment) => (
            <FileListItem
              key={attachment.id}
              name={attachment.name}
              size={formatFileSize(attachment.size)}
              date={formatDayDateTime(attachment.createdAt)}
              checkbox={{
                checked: chosenIds.includes(attachment.id),
                onCheckedChange: (isChosen) => toggle(attachment.id, isChosen),
              }}
              download={attachment.url ? { href: attachment.url, label: `Download ${attachment.name}` } : undefined}
            />
          ))}
          {missingIds.map((id) => (
            <FileListItem
              key={id}
              name={`Attachment ${id}`}
              size="–"
              checkbox={{ checked: true, onCheckedChange: () => toggle(id, false) }}
              isMissing
            />
          ))}
        </FileList>
      ) : (
        <Field.SetHint>The ticket has no attachments.</Field.SetHint>
      )}
      {totalBytes > ATTACHMENT_WARNING_BYTES && (
        <Alert variant="warning">
          The selected files have {formatFileSize(totalBytes)}. Some mail servers reject emails above{" "}
          {formatFileSize(ATTACHMENT_WARNING_BYTES)}. You can still send.
        </Alert>
      )}
      {missingIds.map((id) => (
        <Field.SetError key={id}>Attachment {id} is no longer in the ticket. Reload, or remove it.</Field.SetError>
      ))}
    </>
  );
}

export type ChosenAttachmentListProps = {
  attachments: MessageAttachment[];
  chosenIds: number[];
};

// The attachments that go with the message, read-only, e.g. in the send dialog.
export function ChosenAttachmentList({ attachments, chosenIds }: ChosenAttachmentListProps) {
  const chosen = attachments.filter((attachment) => chosenIds.includes(attachment.id));
  const missingIds = findMissingIds(chosenIds, attachments);

  return (
    <>
      {chosen.length > 0 || missingIds.length > 0 ? (
        <FileList>
          {chosen.map((attachment) => (
            <FileListItem key={attachment.id} name={attachment.name} size={formatFileSize(attachment.size)} icon={PaperclipIcon} />
          ))}
          {missingIds.map((id) => (
            <FileListItem key={id} name={`Attachment ${id}`} size="–" icon={PaperclipIcon} isMissing />
          ))}
        </FileList>
      ) : (
        <Field.SetHint>No attachments.</Field.SetHint>
      )}
      {missingIds.map((id) => (
        <Field.SetError key={id}>Attachment {id} is no longer in the ticket. Close the dialog and remove it.</Field.SetError>
      ))}
    </>
  );
}
