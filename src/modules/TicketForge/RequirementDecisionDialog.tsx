"use client";

import { UploadIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { Field } from "@/components/Field";
import { Segmented } from "@/components/Segmented/Segmented";
import type { FieldDecision, TransferField } from "./api";

const FIELD_LABELS: Record<TransferField, string> = {
  description: "Description",
  internalDescription: "Internal description",
};

const DECISION_LABELS: Record<FieldDecision, string> = { replace: "Replace", append: "Append", skip: "Skip" };

const DECISION_HINTS: Record<FieldDecision, string> = {
  replace: "The content in Odoo is replaced.",
  append: "The new content is added below the content in Odoo.",
  skip: "The field stays as it is in Odoo.",
};

const DECISION_OPTIONS = (Object.keys(DECISION_LABELS) as FieldDecision[]).map((value) => ({
  value,
  label: DECISION_LABELS[value],
}));

export type Decisions = Partial<Record<TransferField, FieldDecision>>;

// Only the asked fields are sent; the server writes the others without asking.
function pickDecisions(fields: TransferField[], decisions: Record<TransferField, FieldDecision>): Decisions {
  return Object.fromEntries(fields.map((field) => [field, decisions[field]]));
}

export type RequirementDecisionDialogProps = {
  // The fields with content in Odoo that was not transferred from here; the
  // dialog is open while there are any.
  fields: TransferField[];
  // E.g. "HD 5212".
  ticketName: string;
  onCancel: () => void;
  onConfirm: (decisions: Decisions) => void;
};

// Only shown when a transfer would overwrite content in Odoo: one decision per
// field, "Replace" preselected.
export function RequirementDecisionDialog({ fields, ticketName, onCancel, onConfirm }: RequirementDecisionDialogProps) {
  const [decisions, setDecisions] = useState<Record<TransferField, FieldDecision>>({
    description: "replace",
    internalDescription: "replace",
  });

  return (
    <Dialog open={fields.length > 0} onOpenChange={(open) => !open && onCancel()}>
      <Dialog.Popup size="small">
        <Dialog.Header>
          <Dialog.Title>Content in Odoo</Dialog.Title>
          <Dialog.Subtitle>These fields in {ticketName} have content that was not transferred from here.</Dialog.Subtitle>
          <Dialog.Close />
        </Dialog.Header>
        <Dialog.Body isSingle>
          {fields.map((field) => (
            <Field.Set key={field} legend={FIELD_LABELS[field]}>
              <Segmented
                aria-label={FIELD_LABELS[field]}
                options={DECISION_OPTIONS}
                value={decisions[field]}
                onValueChange={(value) => setDecisions((current) => ({ ...current, [field]: value }))}
              />
              <Field.SetHint aria-live="polite">{DECISION_HINTS[decisions[field]]}</Field.SetHint>
            </Field.Set>
          ))}
        </Dialog.Body>
        <Dialog.Footer>
          <Dialog.Close>Cancel</Dialog.Close>
          <Button variant="primary" icon={UploadIcon} onClick={() => onConfirm(pickDecisions(fields, decisions))}>
            Transfer
          </Button>
        </Dialog.Footer>
      </Dialog.Popup>
    </Dialog>
  );
}
