import {
  Field as ClientField,
  FieldControl,
  FieldError,
  FieldHint,
  FieldLabel,
  type FieldProps,
  FieldTextarea,
} from "./Field";
import { FieldHeader, FieldRow, FieldSet, FieldSetError, FieldSetHint, FieldTools, FieldValue } from "./FieldLayout";
import { Select } from "./Select";

export type {
  FieldControlProps,
  FieldErrorProps,
  FieldHintProps,
  FieldLabelProps,
  FieldProps,
  FieldTextareaProps,
} from "./Field";
export type { FieldSetProps } from "./FieldLayout";
export type { SelectProps } from "./Select";
export {
  fieldLabelButtonClassName,
  fieldLabelHintClassName,
  fieldLabelTagClassName,
  fieldToggleClassName,
} from "./field-class-names";

// No "use client": server components cannot access properties of a client
// reference, so the parts are attached to a server-safe wrapper instead.
function FieldRoot(props: FieldProps) {
  return <ClientField {...props} />;
}

export const Field = Object.assign(FieldRoot, {
  Label: FieldLabel,
  Hint: FieldHint,
  Error: FieldError,
  Control: FieldControl,
  Textarea: FieldTextarea,
  Select,
  Header: FieldHeader,
  Tools: FieldTools,
  Value: FieldValue,
  Row: FieldRow,
  Set: FieldSet,
  SetHint: FieldSetHint,
  SetError: FieldSetError,
});
