"use client";

import { RefreshCwIcon, SparklesIcon, Undo2Icon } from "lucide-react";
import { useId, useState } from "react";
import { ActionBar, ActionBarSpacer } from "@/components/ActionBar/ActionBar";
import { Alert } from "@/components/Alert/Alert";
import { Button } from "@/components/Button";
import { Composer, ComposerGroup, ComposerHeader } from "@/components/Composer/Composer";
import { EmptyState } from "@/components/EmptyState/EmptyState";
import { Field } from "@/components/Field";
import { Icon } from "@/components/Icon/Icon";
import { Loading } from "@/components/Loading/Loading";
import { Panel } from "@/components/Panel/Panel";
import { Section, SectionHeading } from "@/components/Section/Section";
import type { Requirement } from "./requirements";

const RUN_LABELS = {
  prepare: "Claude is preparing the requirement …",
  refine: "Claude is refining the requirement …",
  undo: "Restoring the version before the AI change …",
} as const;

export type RequirementAiPanelProps = {
  requirement: Requirement;
  run: keyof typeof RUN_LABELS | null;
  // The message of the last failed run.
  error: string;
  // Resolve to true if the run succeeded.
  onPrepare: () => Promise<boolean>;
  onRefine: (instruction: string) => Promise<boolean>;
  onUndo: () => Promise<boolean>;
};

// Claude's feedback for the author; prepare, refine with an instruction and undo.
export function RequirementAiPanel({ requirement, run, error, onPrepare, onRefine, onUndo }: RequirementAiPanelProps) {
  const headingId = useId();
  const [instruction, setInstruction] = useState("");
  const isRunning = run !== null;
  const isDraft = requirement.status === "draft";

  return (
    <Section aria-labelledby={headingId}>
      <Panel>
        <ComposerHeader>
          <SectionHeading id={headingId}>
            <Icon icon={SparklesIcon} />
            Feedback from Claude
          </SectionHeading>
        </ComposerHeader>
        <Composer>
          {run ? (
            <Loading>{RUN_LABELS[run]}</Loading>
          ) : requirement.aiFeedback ? (
            <p lang="de">{requirement.aiFeedback}</p>
          ) : (
            <EmptyState icon={SparklesIcon}>{isDraft ? "Not prepared yet." : "No open points."}</EmptyState>
          )}
          {error && <Alert variant="error">{error}</Alert>}
          <ComposerGroup>
            <Field disabled={isRunning || isDraft}>
              <Field.Label>Instruction for refining</Field.Label>
              <Field.Textarea
                isCompact
                rows={2}
                lang="de"
                placeholder="E.g. „Punkt 3 ist out of scope“"
                value={instruction}
                onChange={(event) => setInstruction(event.currentTarget.value)}
              />
            </Field>
            <ActionBar>
              {isDraft ? (
                <Button variant="primary" icon={SparklesIcon} isLoading={run === "prepare"} disabled={isRunning} onClick={() => void onPrepare()}>
                  Prepare with AI
                </Button>
              ) : (
                <>
                  <Button
                    icon={SparklesIcon}
                    isLoading={run === "refine"}
                    disabled={isRunning || instruction.trim() === ""}
                    onClick={() => void onRefine(instruction)}
                  >
                    Refine
                  </Button>
                  <Button icon={RefreshCwIcon} isLoading={run === "prepare"} disabled={isRunning} onClick={() => void onPrepare()}>
                    Prepare again
                  </Button>
                </>
              )}
              <ActionBarSpacer />
              {requirement.canUndo && (
                <Button variant="ghost" icon={Undo2Icon} isLoading={run === "undo"} disabled={isRunning} onClick={() => void onUndo()}>
                  Undo AI change
                </Button>
              )}
            </ActionBar>
          </ComposerGroup>
        </Composer>
      </Panel>
    </Section>
  );
}
