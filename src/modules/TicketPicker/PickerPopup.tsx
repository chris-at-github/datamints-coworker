"use client";

import { XIcon } from "lucide-react";
import { type KeyboardEvent, type ReactNode, useEffect, useRef } from "react";
import { Alert } from "@/components/Alert/Alert";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { Picker, PickerContent, PickerNavigation } from "@/components/Picker/Picker";

// Marks the search or number input of a view: the dialog starts there, ↑ from the first option
// goes back there.
const START_SELECTOR = "[data-autofocus]";
// Marks the buttons of OptionList, so the arrow keys move between them.
export const OPTION_ATTRIBUTE = "data-picker-option";

// The input of the shown view; also the initial focus of the dialog.
export function findPickerFocus(container: HTMLElement | null): HTMLElement | null {
  return container?.querySelector<HTMLElement>(START_SELECTOR) ?? null;
}

// Ref for the input of a view: it gets the focus when the view appears, e.g. after a click in
// the navigation or on "All teams".
export function useStartFocus<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    ref.current?.focus();
  }, []);

  return ref;
}

// Enter in the input picks the first option; ↓/↑ move between the input and the options.
function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
  const content = event.currentTarget;
  const target = event.target as HTMLElement;
  const options = [...content.querySelectorAll<HTMLElement>(`[${OPTION_ATTRIBUTE}]`)];
  const isStart = target.matches(START_SELECTOR);

  if (event.key === "Enter" && isStart) {
    event.preventDefault();
    options[0]?.click();
    return;
  }

  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
    return;
  }

  const index = options.indexOf(target);

  if (index < 0) {
    if (isStart && event.key === "ArrowDown" && options[0]) {
      event.preventDefault();
      options[0].focus();
    }
    return;
  }

  event.preventDefault();

  if (event.key === "ArrowUp" && index === 0) {
    findPickerFocus(content)?.focus();
    return;
  }

  options[Math.min(options.length - 1, Math.max(0, index + (event.key === "ArrowDown" ? 1 : -1)))].focus();
}

// The popup of the dialog. Base UI mounts its children only while the dialog is open, so the
// pickers keep their state inside it and every opening starts fresh.
export function PickerPopup({ children }: { children: ReactNode }) {
  const popupRef = useRef<HTMLDivElement>(null);

  return (
    <Dialog.Popup ref={popupRef} initialFocus={() => findPickerFocus(popupRef.current) ?? true}>
      {children}
    </Dialog.Popup>
  );
}

export type PickerBodyProps = {
  title: string;
  // NavigationGroups with variant="picker".
  navigation: ReactNode;
  // The content of the chosen entry.
  children: ReactNode;
  error?: string;
  isStoring?: boolean;
  // Shows the footer with "Remove ticket".
  onRemove?: () => void;
  onKeyDownCapture?: (event: KeyboardEvent<HTMLDivElement>) => void;
};

// The content of the picker dialog: navigation on the left, the chosen list on the right.
export function PickerBody({ title, navigation, children, error, isStoring, onRemove, onKeyDownCapture }: PickerBodyProps) {
  return (
    <>
      <Dialog.Header>
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Close />
      </Dialog.Header>
      <Picker onKeyDownCapture={onKeyDownCapture}>
        <PickerNavigation>{navigation}</PickerNavigation>
        <PickerContent onKeyDown={handleKeyDown}>
          {children}
          {error && <Alert variant="error">{error}</Alert>}
        </PickerContent>
      </Picker>
      <p className="visually-hidden" role="status">
        {isStoring ? "Taking over the ticket …" : ""}
      </p>
      {onRemove && (
        <Dialog.Footer>
          <Button variant="ghost" icon={XIcon} onClick={onRemove}>
            Remove ticket
          </Button>
        </Dialog.Footer>
      )}
    </>
  );
}
