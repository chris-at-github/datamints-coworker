// Server only: moves a released ticket through the stages "In Bearbeitung",
// "Zur Abnahme" and "Warten auf Kundeninfo" of its team or project and sets
// its completion. Stage changes never fail the write that caused them; the
// result carries a hint for Claude Code or the user instead.
import { callOdoo } from "@/lib/odoo-client";
import { ODOO_MODELS } from "@/lib/odoo-new-ticket";
import { logAccessCall } from "@/lib/ticket-access-repository";
import {
  freeStageId,
  STAGE_AFTER_SENDING_LABELS,
  STAGE_CHANGED_TOOL,
  STAGE_NAMES,
  type StageAfterSending,
  type StageOption,
} from "@/modules/TicketAccess/access";
import type { Ticket } from "@/modules/Timesheet/entries";

type Many2One = [number, string] | false;

type OdooStage = { id: number; name: string; sequence: number; fold: boolean };

type StageKey = keyof typeof STAGE_NAMES;

// What a stage change did: "changed"; "unchanged" if the ticket stays as it
// is; "paused" if it waits for the customer or the acceptance; "missing" if
// the team or project lacks the stage; "failed" if Odoo failed.
export type StageResult = {
  status: "changed" | "unchanged" | "paused" | "missing" | "failed";
  // "Neu ohne Mail → In Bearbeitung, 0 → 10 %"; empty without a change.
  detail: string;
  // For Claude Code or the user; empty if there is nothing to tell.
  hint: string;
};

const UNCHANGED: StageResult = { status: "unchanged", detail: "", hint: "" };

const START_COMPLETION = 10;
const ACCEPTANCE_COMPLETION = 90;

const STAGE_MODELS = { helpdesk: "helpdesk.stage", project: "project.task.type" } as const;

// "🔵 In Bearbeitung" → "in bearbeitung": letters, digits and single spaces.
const normalize = (name: string) =>
  name
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

type StageState = {
  current: OdooStage | null;
  // The stages of the ticket's team or project, in Odoo's order.
  stages: OdooStage[];
  completion: number;
  // "team" or "project", for hints.
  owner: string;
};

async function readStageState(ticket: Ticket): Promise<StageState> {
  const ownerField = ticket.type === "helpdesk" ? "team_id" : "project_id";
  const [record] = await callOdoo<({ stage_id: Many2One; completion_percentage: number | false } & Record<string, Many2One>)[]>(
    ODOO_MODELS[ticket.type],
    "read",
    { ids: [ticket.odooId], fields: ["stage_id", "completion_percentage", ownerField] },
  );

  if (!record) {
    throw new Error(`Ticket ${ticket.number} is no longer available in Odoo.`);
  }

  const owner = record[ownerField];
  const ownerName = ticket.type === "helpdesk" ? "team" : "project";
  const stages = owner
    ? await callOdoo<OdooStage[]>(STAGE_MODELS[ticket.type], "search_read", {
        domain: [[ticket.type === "helpdesk" ? "team_ids" : "project_ids", "in", [owner[0]]]],
        fields: ["name", "sequence", "fold"],
        order: "sequence asc, id asc",
      })
    : [];
  const currentId = record.stage_id ? record.stage_id[0] : null;

  return {
    current: stages.find((stage) => stage.id === currentId) ?? null,
    stages,
    completion: record.completion_percentage || 0,
    owner: ownerName,
  };
}

const findStage = (stages: OdooStage[], key: StageKey) => stages.find((stage) => normalize(stage.name) === normalize(STAGE_NAMES[key]));

const missing = (state: StageState, key: StageKey): StageResult => ({
  status: "missing",
  detail: "",
  hint: `The ${state.owner} has no stage "${STAGE_NAMES[key]}"; stage and completion stay unchanged.`,
});

async function writeStage(ticket: Ticket, state: StageState, target: OdooStage, minCompletion: number): Promise<StageResult> {
  const completion = Math.max(state.completion, minCompletion);
  const isStageChange = state.current?.id !== target.id;

  if (!isStageChange && completion === state.completion) {
    return UNCHANGED;
  }

  await callOdoo(ODOO_MODELS[ticket.type], "write", {
    ids: [ticket.odooId],
    vals: { stage_id: target.id, completion_percentage: completion },
  });

  const stageText = isStageChange ? `${state.current?.name ?? "–"} → ${target.name}` : target.name;
  const completionText = completion !== state.completion ? `, ${state.completion} → ${completion} %` : "";

  return { status: "changed", detail: `${stageText}${completionText}`, hint: "" };
}

// Claude Code wrote to the ticket: early stages move to "In Bearbeitung" with
// at least 10 %; "Warten auf Kundeninfo" and "Zur Abnahme" only with resume.
// Folded and later stages stay.
export async function startWork(ticket: Ticket, resume: boolean): Promise<StageResult> {
  const state = await readStageState(ticket);
  const inProgress = findStage(state.stages, "inProgress");

  if (!inProgress) {
    return missing(state, "inProgress");
  }

  const { current } = state;

  if (!current || current.fold) {
    return UNCHANGED;
  }

  const isPaused = [findStage(state.stages, "waiting")?.id, findStage(state.stages, "acceptance")?.id].includes(current.id);

  if (isPaused && !resume) {
    return {
      status: "paused",
      detail: "",
      hint: `The ticket stays in "${current.name}"; to move it back to "${inProgress.name}", ask the user and pass resumeWork.`,
    };
  }

  const isEarly = state.stages.indexOf(current) < state.stages.indexOf(inProgress);

  if (!isPaused && !isEarly && current.id !== inProgress.id) {
    return UNCHANGED;
  }

  return writeStage(ticket, state, inProgress, START_COMPLETION);
}

// The stages after sending that the ticket can go to, besides "unchanged":
// the known ones its team or project has; without any of them all open
// stages, in Odoo's order. The current stage is never offered, since
// "unchanged" keeps it. current is the name of the
// ticket's stage, which "unchanged" keeps.
export async function readStageChoice(ticket: Ticket): Promise<{ current: string; options: StageOption[] }> {
  const state = await readStageState(ticket);

  return { current: state.current?.name ?? "", options: findStageOptions(state) };
}

// The name of the ticket's stage in Odoo, e.g. "In Bearbeitung"; empty without one.
export async function readCurrentStage(ticket: Ticket): Promise<string> {
  const [record] = await callOdoo<{ stage_id: Many2One }[]>(ODOO_MODELS[ticket.type], "read", {
    ids: [ticket.odooId],
    fields: ["stage_id"],
  });

  return record?.stage_id ? record.stage_id[1] : "";
}

export async function readStageOptions(ticket: Ticket): Promise<StageOption[]> {
  return findStageOptions(await readStageState(ticket));
}

function findStageOptions({ current, stages }: StageState): StageOption[] {
  const known = (["acceptance", "waiting"] as const).filter((key) => findStage(stages, key));

  if (known.length > 0) {
    return known
      .filter((key) => findStage(stages, key)?.id !== current?.id)
      .map((key) => ({ value: key, label: STAGE_AFTER_SENDING_LABELS[key] }));
  }

  return stages
    .filter((stage) => !stage.fold && stage.id !== current?.id)
    .map((stage) => ({ value: `stage-${stage.id}` as const, label: stage.name }));
}

// Whether the ticket's team or project has the known stage Claude Code
// proposes; the current stage counts, since writing the draft moves the
// ticket to "In Bearbeitung" first.
export async function hasKnownStage(ticket: Ticket, stage: "unchanged" | "acceptance" | "waiting"): Promise<boolean> {
  return stage === "unchanged" || findStage((await readStageState(ticket)).stages, stage) !== undefined;
}

// Whether the ticket can go to the stage after sending right now.
export async function isStageOffered(ticket: Ticket, stage: StageAfterSending): Promise<boolean> {
  return stage === "unchanged" || (await readStageOptions(ticket)).some((option) => option.value === stage);
}

// The user sent the customer message and chose the next stage.
export async function applyStageAfterSending(ticket: Ticket, stage: StageAfterSending): Promise<StageResult> {
  if (stage === "unchanged") {
    return UNCHANGED;
  }

  const state = await readStageState(ticket);
  const freeId = freeStageId(stage);

  // A free stage keeps the completion; it must still be an open stage of the
  // team or project.
  if (freeId !== null) {
    const target = state.stages.find((candidate) => candidate.id === freeId && !candidate.fold);

    return target
      ? writeStage(ticket, state, target, 0)
      : { status: "missing", detail: "", hint: `Stage ${freeId} is no longer an open stage of the ${state.owner}; the stage stays.` };
  }

  const key = stage as "acceptance" | "waiting";
  const target = findStage(state.stages, key);

  if (!target) {
    return missing(state, key);
  }

  return writeStage(ticket, state, target, key === "acceptance" ? ACCEPTANCE_COMPLETION : 0);
}

// Runs a stage change and logs it; a failure becomes a hint, so the write
// that caused it (note, draft, sending) still succeeds.
export async function changeStageLogged(
  accessId: string,
  ticket: Ticket,
  change: () => Promise<StageResult>,
): Promise<StageResult> {
  let result: StageResult;

  try {
    result = await change();
  } catch (error) {
    console.error(error);
    result = {
      status: "failed",
      detail: "",
      hint: `The stage could not be changed: ${error instanceof Error ? error.message : "Odoo failed"}`,
    };
  }

  // A ticket that stays in its stage on purpose needs no log entry.
  if (result.status === "changed" || result.status === "missing" || result.status === "failed") {
    await logAccessCall({
      accessId,
      tool: STAGE_CHANGED_TOOL,
      number: ticket.number,
      ok: result.status === "changed",
      error: result.status === "changed" ? "" : result.hint,
      detail: result.detail,
    });
  }

  return result;
}
