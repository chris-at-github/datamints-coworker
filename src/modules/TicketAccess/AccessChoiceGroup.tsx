"use client";

import { Choice, ChoiceGroup } from "@/components/Choice/Choice";
import { Ticket } from "@/components/Ticket/Ticket";
import { TicketNumber } from "@/components/Ticket/TicketNumber";
import { getRowKey } from "@/modules/TicketPicker/tickets";
import type { TicketAccess } from "./access";

export type AccessChoiceGroupProps = {
  access: TicketAccess;
  // Key of the chosen candidate; null before a choice.
  value: string | null;
  onChange: (candidateKey: string) => void;
  disabled?: boolean;
};

// The tickets an ambiguous number matches, as cards; the Grant button grants the chosen one.
export function AccessChoiceGroup({ access, value, onChange, disabled }: AccessChoiceGroupProps) {
  return (
    <ChoiceGroup aria-label={`Choose the ticket for ${access.requestedNumber}`}>
      {access.candidates.map((candidate) => {
        const key = getRowKey(candidate);

        return (
          <Choice
            key={key}
            name={`choice-${access.id}`}
            value={key}
            checked={value === key}
            onChange={() => onChange(key)}
            disabled={disabled}
          >
            <Ticket
              type={candidate.type}
              title={candidate.title}
              titleLang="de"
              number={<TicketNumber number={candidate.number} />}
              project={candidate.context || undefined}
              size="small"
            />
          </Choice>
        );
      })}
    </ChoiceGroup>
  );
}
