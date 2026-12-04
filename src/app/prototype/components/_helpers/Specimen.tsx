import type { ReactNode } from "react";
import styles from "../../prototype.module.css";

export type SpecimenProps = {
  name: string;
  // Design classes, e.g. ".button".
  classes: string;
  note?: string;
  children: ReactNode;
};

// One component on the component page: name and note on the left, examples on the right.
export function Specimen({ name, classes, note, children }: SpecimenProps) {
  return (
    <div className={styles.specimen}>
      <div className={styles.specimen__name}>
        <h3>{name}</h3>
        <code>{classes}</code>
        {note && <p className={styles.specimen__note}>{note}</p>}
      </div>
      <div className={styles.specimen__stage}>{children}</div>
    </div>
  );
}
