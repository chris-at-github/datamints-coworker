import styles from "./Field.module.css";

// Classes for components that sit inside a field (selectors across components, see the plan).
// A Button or IconButton in the label (Field.Label or Field.Header).
export const fieldLabelButtonClassName = styles["field__button"];
// A Tag in the label.
export const fieldLabelTagClassName = styles["field__tag"];
// A CheckboxField below the control, e.g. "Show original".
export const fieldToggleClassName = styles["field__toggle"];
// A short hint inside the label, e.g. "optional".
export const fieldLabelHintClassName = styles["field__hint"];
