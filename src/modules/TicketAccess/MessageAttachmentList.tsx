"use client";

import { Button } from "@/components/Button";
import { Checkbox } from "@/components/Checkbox/Checkbox";
import { formatDateTime } from "@/lib/date";
import { ATTACHMENT_WARNING_BYTES, formatFileSize, type MessageAttachment } from "./access";
import styles from "./MessageAttachmentList.module.css";

export type MessageAttachmentListProps = {
  // Null while loading.
  attachments: MessageAttachment[] | null;
  error: string;
  isLoading: boolean;
  chosenIds: number[];
  // Without it the list is read-only and shows the chosen attachments only,
  // e.g. in the send dialog.
  onChosenChange?: (chosenIds: number[]) => void;
  onReload: () => void;
};

// The chosen ids that are not attachments of the ticket anymore.
export function findMissingIds(chosenIds: number[], attachments: MessageAttachment[] | null): number[] {
  return attachments ? chosenIds.filter((id) => !attachments.some((attachment) => attachment.id === id)) : [];
}

function AttachmentName({ attachment }: { attachment: MessageAttachment }) {
  return attachment.url ? (
    <a href={attachment.url} target="_blank" rel="noreferrer">
      {attachment.name}
    </a>
  ) : (
    attachment.name
  );
}

// The ticket's attachments to send with the customer message: a checkbox per
// file, or read-only the chosen ones. Files with the same name differ by
// date; chosen files gone from Odoo are listed so they can be removed.
export function MessageAttachmentList({
  attachments,
  error,
  isLoading,
  chosenIds,
  onChosenChange,
  onReload,
}: MessageAttachmentListProps) {
  const isEditable = onChosenChange !== undefined;
  const shown = attachments?.filter((attachment) => isEditable || chosenIds.includes(attachment.id)) ?? [];
  const missingIds = findMissingIds(chosenIds, attachments);
  const totalBytes = shown.filter((attachment) => chosenIds.includes(attachment.id)).reduce((sum, attachment) => sum + attachment.size, 0);

  function toggle(id: number, isChosen: boolean) {
    onChosenChange?.(isChosen ? [...chosenIds, id] : chosenIds.filter((chosenId) => chosenId !== id));
  }

  return (
    <div className={styles["attachment-list"]}>
      {error ? (
        <p className={styles["attachment-list__error"]} role="alert">
          {error}
        </p>
      ) : attachments === null ? (
        <p className={styles["attachment-list__muted"]}>Loading attachments …</p>
      ) : (
        <>
          {shown.length === 0 && missingIds.length === 0 && (
            <p className={styles["attachment-list__muted"]}>
              {isEditable ? "The ticket has no attachments." : "No attachments."}
            </p>
          )}
          {(shown.length > 0 || missingIds.length > 0) && (
            <ul className={styles["attachment-list__items"]}>
              {shown.map((attachment) => (
                <li key={attachment.id} className={styles["attachment-list__item"]}>
                  {isEditable && (
                    <Checkbox
                      checked={chosenIds.includes(attachment.id)}
                      onCheckedChange={(isChosen) => toggle(attachment.id, isChosen)}
                      aria-label={`Attach ${attachment.name}`}
                    />
                  )}
                  <span>
                    <AttachmentName attachment={attachment} />{" "}
                    <span className={styles["attachment-list__muted"]}>
                      {formatFileSize(attachment.size)} · {formatDateTime(attachment.createdAt)}
                    </span>
                  </span>
                </li>
              ))}
              {missingIds.map((id) => (
                <li key={id} className={styles["attachment-list__item"]}>
                  {isEditable && <Checkbox checked onCheckedChange={() => toggle(id, false)} aria-label={`Remove attachment ${id}`} />}
                  <span className={styles["attachment-list__error"]}>Attachment {id} is no longer in the ticket; remove it.</span>
                </li>
              ))}
            </ul>
          )}
          {totalBytes > ATTACHMENT_WARNING_BYTES && (
            <p className={styles["attachment-list__warning"]}>
              The chosen attachments have {formatFileSize(totalBytes)}; mail servers may refuse emails above{" "}
              {formatFileSize(ATTACHMENT_WARNING_BYTES)}.
            </p>
          )}
        </>
      )}
      <p className={styles["attachment-list__muted"]}>
        Files come from the ticket; upload them in Odoo, then{" "}
        <Button onClick={onReload} disabled={isLoading}>
          Reload
        </Button>
      </p>
    </div>
  );
}
