"use client";

import { PlusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Alert } from "@/components/Alert/Alert";
import { Button } from "@/components/Button";
import { CheckboxField } from "@/components/Checkbox/Checkbox";
import { Dialog } from "@/components/Dialog";
import { Field, fieldLabelHintClassName } from "@/components/Field";
import { createRequirement } from "./api";

// "New" in the page header: raw text and an optional title; creating opens the new requirement,
// which starts the AI preparation right away if the checkbox is checked.
export function RequirementCreateDialog() {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [isRawMissing, setIsRawMissing] = useState(false);

  function handleOpenChange(open: boolean) {
    if (open) {
      setError("");
      setIsRawMissing(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const rawText = String(data.get("rawText")).trim();

    if (!rawText) {
      setIsRawMissing(true);
      setError("Paste the raw text first.");
      form.querySelector<HTMLTextAreaElement>("textarea[name='rawText']")?.focus();
      return;
    }

    setIsSaving(true);
    setIsRawMissing(false);
    setError("");

    try {
      const requirement = await createRequirement(rawText, String(data.get("title")).trim());
      const prepare = data.get("prepare") === "on" ? "?prepare=1" : "";

      router.push(`/ticket-forge/${requirement.id}${prepare}`);
    } catch (createError) {
      console.error(createError);
      setError("The requirement could not be created. Try again in a moment.");
      setIsSaving(false);
    }
  }

  return (
    <Dialog onOpenChange={handleOpenChange}>
      <Dialog.Trigger render={<Button variant="primary" icon={PlusIcon} />}>New</Dialog.Trigger>
      <Dialog.Popup>
        <Dialog.Form noValidate onSubmit={(event) => void handleSubmit(event)}>
          <Dialog.Header>
            <Dialog.Title>New requirement</Dialog.Title>
            <Dialog.Close />
          </Dialog.Header>
          <Dialog.Body isSingle>
            <Field>
              <Field.Label>
                Title <span className={fieldLabelHintClassName}>optional</span>
              </Field.Label>
              <Field.Control name="title" lang="de" autoComplete="off" placeholder="Short, without the customer name" />
            </Field>
            <Field invalid={isRawMissing}>
              <Field.Label>Raw text</Field.Label>
              <Field.Hint>Notes from a meeting or the text of an email. Cannot be changed later.</Field.Hint>
              <Field.Textarea name="rawText" lang="de" required autoFocus />
            </Field>
            <CheckboxField name="prepare" defaultChecked>
              Prepare with AI right away
            </CheckboxField>
          </Dialog.Body>
          {error && (
            <Dialog.Error>
              <Alert variant="error">{error}</Alert>
            </Dialog.Error>
          )}
          <Dialog.Footer>
            <Button type="submit" variant="primary" icon={PlusIcon} isLoading={isSaving}>
              Create
            </Button>
          </Dialog.Footer>
        </Dialog.Form>
      </Dialog.Popup>
    </Dialog>
  );
}
