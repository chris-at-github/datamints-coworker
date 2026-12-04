import { type ChangeEvent, type ReactNode, useId } from "react";
import { mergeClassName } from "@/lib/class-names";
import styles from "./Segmented.module.css";

export type SegmentedOption<Value extends string> = {
  value: Value;
  label: ReactNode;
};

export type SegmentedProps<Value extends string> = {
  options: SegmentedOption<Value>[];
  // Controlled value; or defaultValue for an uncontrolled group (e.g. in a form).
  value?: Value;
  defaultValue?: Value;
  onValueChange?: (value: Value) => void;
  // Form field name; generated if not given.
  name?: string;
  // Names the group for screen readers, e.g. "Stage after sending".
  "aria-label"?: string;
  "aria-labelledby"?: string;
  // Compact switch next to a label.
  size?: "default" | "small";
  disabled?: boolean;
  className?: string;
};

// A radio group in the look of tiles; arrow keys move between the options like any radio group.
export function Segmented<Value extends string>({
  options,
  value,
  defaultValue,
  onValueChange,
  name,
  size = "default",
  disabled,
  className,
  ...aria
}: SegmentedProps<Value>) {
  const id = useId();
  const groupName = name ?? id;
  const handleChange = onValueChange
    ? (event: ChangeEvent<HTMLInputElement>) => onValueChange(event.target.value as Value)
    : undefined;

  return (
    <div
      className={mergeClassName(styles.segmented, size === "small" ? styles["segmented--small"] : undefined, className)}
      role="radiogroup"
      {...aria}
    >
      {options.map((option, index) => {
        const inputId = `${id}-${index}`;
        return (
          <span key={option.value} className={styles.segmented__option}>
            <input
              className={styles.segmented__input}
              type="radio"
              id={inputId}
              name={groupName}
              value={option.value}
              checked={value === undefined ? undefined : value === option.value}
              defaultChecked={defaultValue === undefined ? undefined : defaultValue === option.value}
              onChange={handleChange}
              disabled={disabled}
            />
            <label className={styles.segmented__label} htmlFor={inputId}>
              {option.label}
            </label>
          </span>
        );
      })}
    </div>
  );
}
