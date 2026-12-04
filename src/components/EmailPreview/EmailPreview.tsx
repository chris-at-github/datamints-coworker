import type { ComponentProps, ReactNode } from "react";
import { mergeClassName } from "@/lib/class-names";
import styles from "./EmailPreview.module.css";

export type EmailPreviewProps = Omit<ComponentProps<"div">, "children"> & {
  // HTML from the app's own Markdown converter, or children.
  html?: string;
  children?: ReactNode;
  // Shown instead of the body, e.g. field errors and a hint.
  errors?: ReactNode;
  // Language of the content, e.g. "de".
  bodyLang?: string;
  // Without minimum height.
  isCompact?: boolean;
  // Raw text: line breaks stay.
  isPlain?: boolean;
};

// Scrollable content needs tabIndex={0} and an aria-label to be reachable by keyboard.
export function EmailPreview({
  html,
  children,
  errors,
  bodyLang,
  isCompact,
  isPlain,
  className,
  ...props
}: EmailPreviewProps) {
  const bodyClassName = mergeClassName(styles["email-preview__body"], isPlain ? styles["email-preview__body--plain"] : undefined);

  return (
    <div
      className={mergeClassName(styles["email-preview"], isCompact ? styles["email-preview--compact"] : undefined, className)}
      {...props}
    >
      {errors ? (
        <div className={styles["email-preview__errors"]}>{errors}</div>
      ) : html === undefined ? (
        <div className={bodyClassName} lang={bodyLang}>
          {children}
        </div>
      ) : (
        <div className={bodyClassName} lang={bodyLang} dangerouslySetInnerHTML={{ __html: html }} />
      )}
    </div>
  );
}
