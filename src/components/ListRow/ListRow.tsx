import { CornerDownRightIcon } from "lucide-react";
import type { ReactNode, Ref } from "react";
import { Icon } from "@/components/Icon/Icon";
import { mergeClassName } from "@/lib/class-names";
import styles from "./ListRow.module.css";

export type ListRowProps = {
  // Usually a Ticket with size="default" (size="small" in a child row, isMuted in a muted row).
  main: ReactNode;
  // Small buttons only.
  actions?: ReactNode;
  // Over the full width, e.g. choice cards or an error; each part in its own row.
  full?: ReactNode[];
  // Child entry in the card of its parent, with a corner icon before the main content.
  isChild?: boolean;
  // Highlights the row briefly after a change.
  isFlashing?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
};

export function ListRow({ main, actions, full, isChild, isFlashing, className, ref }: ListRowProps) {
  return (
    <div
      ref={ref}
      className={mergeClassName(
        styles["list-row"],
        isChild ? styles["list-row--child"] : undefined,
        isFlashing ? styles["list-row--flash"] : undefined,
        className,
      )}
    >
      <div className={styles["list-row__main"]}>
        {isChild && <Icon icon={CornerDownRightIcon} className={styles["list-row__corner"]} />}
        {main}
      </div>
      {actions && <div className={styles["list-row__actions"]}>{actions}</div>}
      {full?.map(
        (part, index) =>
          part && (
            <div key={index} className={styles["list-row__full"]}>
              {part}
            </div>
          ),
      )}
    </div>
  );
}
