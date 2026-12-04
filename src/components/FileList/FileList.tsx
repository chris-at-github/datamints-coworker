import { FileTextIcon } from "lucide-react";
import { type ComponentProps, type ReactNode, useId } from "react";
import { Checkbox, type CheckboxProps } from "@/components/Checkbox/Checkbox";
import { Icon, type IconComponent } from "@/components/Icon/Icon";
import { mergeClassName } from "@/lib/class-names";
import styles from "./FileList.module.css";

export function FileList({ className, ...props }: ComponentProps<"ul">) {
  return <ul className={mergeClassName(styles["file-list"], className)} {...props} />;
}

export type FileListItemProps = {
  name: ReactNode;
  // Formatted, e.g. "1.2 MB".
  size: ReactNode;
  // Formatted; hidden on mobile.
  date?: ReactNode;
  icon?: IconComponent;
  // With a checkbox the name is its label; without, the row is read-only.
  checkbox?: Omit<CheckboxProps, "id">;
  // No longer in the ticket.
  isMissing?: boolean;
};

export function FileListItem({ name, size, date, icon = FileTextIcon, checkbox, isMissing }: FileListItemProps) {
  const id = useId();
  const nameContent = (
    <>
      <Icon icon={icon} />
      {name}
    </>
  );

  return (
    <li
      className={mergeClassName(
        styles.file,
        checkbox ? undefined : styles["file--readonly"],
        isMissing ? styles["file--missing"] : undefined,
      )}
    >
      {checkbox && <Checkbox id={id} {...checkbox} />}
      {checkbox ? (
        <label className={styles["file__name"]} htmlFor={id}>
          {nameContent}
        </label>
      ) : (
        <span className={styles["file__name"]}>{nameContent}</span>
      )}
      <span className={styles["file__size"]}>{size}</span>
      {date && <span className={styles["file__date"]}>{date}</span>}
    </li>
  );
}
