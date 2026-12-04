import type { ComponentProps } from "react";
import { mergeClassName } from "@/lib/class-names";
import styles from "./Section.module.css";

export type SectionProps = ComponentProps<"section"> & {
  isTight?: boolean;
};

// Name the section with aria-labelledby (pointing to its SectionHeading) or aria-label.
export function Section({ isTight, className, ...props }: SectionProps) {
  return (
    <section
      className={mergeClassName(styles.section, isTight ? styles["section--tight"] : undefined, className)}
      {...props}
    />
  );
}

// May sit deeper than the section itself, e.g. in the header of a composer.
export function SectionHeading({ className, ...props }: ComponentProps<"h2">) {
  return <h2 className={mergeClassName(styles["section__heading"], className)} {...props} />;
}
