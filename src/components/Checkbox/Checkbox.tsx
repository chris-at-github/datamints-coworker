"use client";

import { type ChangeEvent, type ComponentProps, type ReactNode, useEffect, useRef } from "react";
import { mergeClassName } from "@/lib/class-names";
import styles from "./Checkbox.module.css";

export type CheckboxProps = Omit<ComponentProps<"input">, "type" | "ref" | "children"> & {
  // Mixed state, e.g. "select all" with some rows selected; only settable from script.
  indeterminate?: boolean;
  onCheckedChange?: (checked: boolean) => void;
};

// Native <input type="checkbox">: the browser handles keyboard, form value and the
// accessible state. Without a label element around it the checkbox needs an aria-label.
export function Checkbox({ indeterminate = false, onCheckedChange, onChange, className, ...props }: CheckboxProps) {
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange?.(event);
    onCheckedChange?.(event.target.checked);
  };

  return (
    <input
      ref={ref}
      className={mergeClassName(styles.checkbox, className)}
      type="checkbox"
      onChange={handleChange}
      {...props}
    />
  );
}

export type CheckboxFieldProps = CheckboxProps & {
  // The label text.
  children: ReactNode;
  // Class of the label, e.g. fieldToggleClassName below a field.
  className?: string;
  checkboxClassName?: string;
};

export function CheckboxField({ children, className, checkboxClassName, ...props }: CheckboxFieldProps) {
  return (
    <label className={mergeClassName(styles["checkbox-field"], className)}>
      <Checkbox className={checkboxClassName} {...props} />
      {children}
    </label>
  );
}
