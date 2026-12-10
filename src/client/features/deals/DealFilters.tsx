import {
  CalendarDotsIcon,
  CircleDashedIcon,
  FlagIcon,
} from "@phosphor-icons/react";
import {
  countsFor,
  type ListFilter,
} from "@/client/components/table/FiltersMenu";
import { DealStageIndicator } from "@/client/features/deals/DealStage";
import type { DealListSearch } from "@/client/features/deals/dealSearch";
import { chosen } from "@/client/features/records/ListFilters";
import { DEAL_STAGE_LABELS, DEAL_STAGE_ORDER } from "@/shared/deal-stages";
import { CLOSING_WINDOWS, type ClosingWindow } from "@/types/schemas/deals";
import type { FacetCounts } from "@/types/schemas/records";

// The deals list's own filters, after the shared search and owner filter:
// the pipeline or the outcomes, stages, and when deals are expected to close,
// each offering the values the list's search finds deals for.

const STATUS_OPTIONS = [
  { value: "open", label: "Open" },
  { value: "closed", label: "Closed" },
];

const STAGE_OPTIONS = DEAL_STAGE_ORDER.map((stage) => ({
  value: stage,
  label: DEAL_STAGE_LABELS[stage],
}));

const CLOSING_LABELS: Record<ClosingWindow, string> = {
  overdue: "Overdue",
  "this-month": "This month",
  "next-month": "Next month",
  later: "Later",
  none: "No close date",
};

const CLOSING_OPTIONS = CLOSING_WINDOWS.map((window) => ({
  value: window,
  label: CLOSING_LABELS[window],
}));

export function dealFilters(
  search: DealListSearch,
  onSearchChange: (update: Partial<DealListSearch>) => void,
  facetCounts: FacetCounts | undefined,
): ListFilter[] {
  return [
    {
      key: "status",
      label: "Status",
      icon: CircleDashedIcon,
      single: true,
      options: STATUS_OPTIONS,
      counts: countsFor(facetCounts, "status"),
      value: search.status ? [search.status] : [],
      onChange: ([status]) =>
        onSearchChange({
          status: status === "open" || status === "closed" ? status : undefined,
          page: undefined,
        }),
    },
    {
      key: "stage",
      label: "Stage",
      icon: FlagIcon,
      options: STAGE_OPTIONS,
      counts: countsFor(facetCounts, "stage"),
      value: search.stage ?? [],
      renderOption: (option) => {
        const stage = DEAL_STAGE_ORDER.find((value) => value === option.value);
        return stage ? <DealStageIndicator stage={stage} /> : option.label;
      },
      onChange: (values) =>
        onSearchChange({
          stage: chosen(
            DEAL_STAGE_ORDER.filter((stage) => values.includes(stage)),
          ),
          page: undefined,
        }),
    },
    {
      key: "closing",
      label: "Closing",
      icon: CalendarDotsIcon,
      options: CLOSING_OPTIONS,
      counts: countsFor(facetCounts, "closing"),
      value: search.closing ?? [],
      onChange: (values) =>
        onSearchChange({
          closing: chosen(
            CLOSING_WINDOWS.filter((window) => values.includes(window)),
          ),
          page: undefined,
        }),
    },
  ];
}
