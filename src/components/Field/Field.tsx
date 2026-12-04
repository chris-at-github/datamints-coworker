"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { mergeClassName, mergeStateClassName } from "@/lib/class-names";
import styles from "./Field.module.css";

// Client component: the parts merge className functions, see Button.tsx.
// index.tsx assembles them as Field.Label etc.

export type FieldProps = BaseField.Root.Props & {
  // Narrow field, e.g. number or date.
  isNarrow?: boolean;
};

// Links label, hint, error and control, so the control gets its name and description.
export function Field({ isNarrow, className, ...props }: FieldProps) {
  return (
    <BaseField.Root
      className={mergeStateClassName(mergeClassName(styles.field, isNarrow ? styles["field--narrow"] : undefined), className)}
      {...props}
    />
  );
}

export type FieldLabelProps = BaseField.Label.Props;

export function FieldLabel({ className, ...props }: FieldLabelProps) {
  return <BaseField.Label className={mergeStateClassName(styles.field__label, className)} {...props} />;
}

export type FieldHintProps = BaseField.Description.Props;

// Linked to the control with aria-describedby.
export function FieldHint({ className, ...props }: FieldHintProps) {
  return <BaseField.Description className={mergeStateClassName(styles.field__hint, className)} {...props} />;
}

export type FieldErrorProps = BaseField.Error.Props;

// Shown when the validation fails; match={true} shows it always, e.g. for an error from the server.
export function FieldError({ className, ...props }: FieldErrorProps) {
  return <BaseField.Error className={mergeStateClassName(styles.field__error, className)} {...props} />;
}

export type FieldControlProps = BaseField.Control.Props;

// Single-line input (.input).
export function FieldControl({ className, ...props }: FieldControlProps) {
  return <BaseField.Control className={mergeStateClassName(styles.input, className)} {...props} />;
}

export type FieldTextareaProps = Omit<BaseField.Control.Props, "render"> & {
  rows?: number;
  // Without minimum height.
  isCompact?: boolean;
};

// Multiline text (.textarea); grows with its content.
export function FieldTextarea({ rows, isCompact, className, ...props }: FieldTextareaProps) {
  return (
    <BaseField.Control
      className={mergeStateClassName(
        mergeClassName(styles.textarea, isCompact ? styles["textarea--compact"] : undefined),
        className,
      )}
      render={<textarea rows={rows} />}
      {...props}
    />
  );
}
