import { type ComponentProps, type ReactNode, useId } from "react";
import { Indicator } from "@/components/Indicator/Indicator";
import { mergeClassName } from "@/lib/class-names";
import styles from "./ListSection.module.css";

export type ListSectionProps = Omit<ComponentProps<"section">, "title"> & {
  // Visible heading; without it pass an aria-label, e.g. for a section with only a collapsible.
  heading?: ReactNode;
  count?: number;
  isCountPrimary?: boolean;
  // Directly after another section, when only a collapsible follows.
  isTight?: boolean;
};

export function ListSection({ heading, count, isCountPrimary, isTight, className, children, ...props }: ListSectionProps) {
  const headingId = useId();

  return (
    <section
      className={mergeClassName(styles["list-section"], isTight ? styles["list-section--tight"] : undefined, className)}
      aria-labelledby={heading ? headingId : undefined}
      {...props}
    >
      {heading && (
        <h2 className={styles["list-section__heading"]} id={headingId}>
          {heading}
          {count !== undefined && <Indicator isPrimary={isCountPrimary}>{count}</Indicator>}
        </h2>
      )}
      {children}
    </section>
  );
}

export type ListSectionPanelProps = ComponentProps<"div">;

// Gray area (theme muted) with white cards inside.
export function ListSectionPanel({ className, ...props }: ListSectionPanelProps) {
  return <div className={mergeClassName(styles["list-section__panel"], className)} data-theme="muted" {...props} />;
}
