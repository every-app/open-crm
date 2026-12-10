import type { DealStage } from "@/shared/crm-enums";

/**
 * Open stages each have their own hue, in order: blue, orange, violet, amber
 * (checked with the dataviz validator in both themes, each at least 3:1 on the
 * panel; none is green, so none reads as done). A list with more open stages
 * starts the four again, so neighbours always differ; the names under the bar
 * tell the repeats apart.
 */
export const OPEN_STAGE_COLORS = [
  "bg-chart-1",
  "bg-chart-2",
  "bg-violet-500 dark:bg-violet-400",
  "bg-chart-4",
];

/** Done green (a won deal, a list's Done stage) and dropped grey. The grey is
 * Optic's ink-2 at 60%, the lowest step that keeps 3:1 on the panel in both
 * themes; a step lighter in dark sits too close to done green. */
export const DONE_STAGE_COLOR = "bg-stage-done";
export const DROPPED_STAGE_COLOR = "bg-muted-foreground/60";

/**
 * A deal stage's colour, the same on the Overview's pipeline chart and on the
 * stage dots in tables, sheets and filters. Closed stages show the outcome:
 * won green, lost red, unqualified grey.
 */
export const STAGE_COLOR: Record<DealStage, string> = {
  DEMO_BOOKED: OPEN_STAGE_COLORS[0],
  QUALIFIED_TO_BUY: OPEN_STAGE_COLORS[1],
  DECISION_MAKER_BOUGHT_IN: OPEN_STAGE_COLORS[2],
  CONTRACT_SENT: OPEN_STAGE_COLORS[3],
  CLOSED_WON: DONE_STAGE_COLOR,
  CLOSED_LOST: "bg-destructive",
  UNQUALIFIED_TO_BUY: DROPPED_STAGE_COLOR,
};
