"use client";

import { Alert } from "@/components/Alert/Alert";
import { EmailPreview } from "@/components/EmailPreview/EmailPreview";
import { Field } from "@/components/Field";
import { Loading } from "@/components/Loading/Loading";
import { RecipientList, RecipientListItem } from "@/components/RecipientList/RecipientList";
import { Segmented } from "@/components/Segmented/Segmented";
import { type MessageRecipient, STAGE_AFTER_SENDING_LABELS, type StageAfterSending, type StageOption } from "./access";
import { checkMessage, messageToHtml } from "./message";

// Parts of the customer message shared by the composer and the send dialog.

export type MessagePreviewProps = {
  message: string;
  id?: string;
  isCompact?: boolean;
};

// The email body as Odoo receives it; only rendered for a valid draft, so
// nothing the check refuses (e.g. a "javascript:" link) reaches the page.
export function MessagePreview({ message, id, isCompact }: MessagePreviewProps) {
  const problem = checkMessage(message);

  return (
    <EmailPreview
      id={id}
      isCompact={isCompact}
      bodyLang="de"
      html={problem ? undefined : messageToHtml(message)}
      errors={
        problem && (
          <Field>
            <Field.Error match>{problem}</Field.Error>
            <Field.Hint>Allowed: paragraphs, line breaks, lists, bold, italic and links (http, https, mailto).</Field.Hint>
          </Field>
        )
      }
    />
  );
}

export type MessageRecipientsProps = {
  // Null before the first load.
  recipients: MessageRecipient[] | null;
  error: string;
  isLoading: boolean;
};

// Who gets the message as Odoo determines it: the ticket's followers.
export function MessageRecipients({ recipients, error, isLoading }: MessageRecipientsProps) {
  return (
    <Field>
      <Field.Label nativeLabel={false} render={<span />}>
        Recipients
      </Field.Label>
      {isLoading ? (
        <Loading>Loading recipients …</Loading>
      ) : error || recipients === null ? (
        <Alert variant="error">{error}</Alert>
      ) : recipients.length === 0 ? (
        <Field.Error match>No recipients. Add the customer as a follower of the ticket in Odoo, then reload.</Field.Error>
      ) : (
        <RecipientList>
          {recipients.map((recipient) => (
            <RecipientListItem
              key={recipient.partnerId}
              name={recipient.name}
              email={recipient.email}
              note={recipient.delivery === "inbox" ? "· Odoo inbox only" : undefined}
            />
          ))}
        </RecipientList>
      )}
    </Field>
  );
}

export type MessageStageChoiceProps = {
  // The ticket's stage, the label of "unchanged"; empty if unknown.
  current: string;
  // Null while loading; the stages besides "unchanged" the ticket can go to.
  options: StageOption[] | null;
  value: StageAfterSending;
  onChange: (value: StageAfterSending) => void;
};

// Where the ticket goes after sending; only stages of its team or project.
export function MessageStageChoice({ current, options, value, onChange }: MessageStageChoiceProps) {
  return (
    <Field.Set legend="Stage after sending">
      {options === null ? (
        <Loading>Loading stages …</Loading>
      ) : (
        <Segmented
          aria-label="Stage after sending"
          options={[{ value: "unchanged" as StageAfterSending, label: current || STAGE_AFTER_SENDING_LABELS.unchanged }, ...options]}
          value={value}
          onValueChange={onChange}
        />
      )}
    </Field.Set>
  );
}
