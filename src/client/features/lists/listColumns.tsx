import type { ColumnDef } from "@tanstack/react-table";
import { useMutation } from "@tanstack/react-query";
import { AlarmIcon } from "@phosphor-icons/react";
import { cssVars } from "@/client/components/optic";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/client/components/ui/select";
import { LIST_TONE } from "@/client/features/lists/listColors";
import { EmptyValue } from "@/client/features/records/cells";
import { useInvalidateRecords } from "@/client/features/records/recordQueries";
import type { ListSummary } from "@/server/features/lists/services/ListService";
import { setListStage } from "@/serverFunctions/lists";
import type { ListColor } from "@/types/schemas/lists";
import { NO_STAGE } from "@/types/schemas/records";

/** A row's list, as the contacts and companies lists return it. */
type ListChip = {
  id: string;
  name: string;
  color: ListColor;
  stageId: string | null;
  stage: string | null;
  due: boolean;
};

type RowWithLists = { id: string; lists: ListChip[] };

/** A list's name with its color, and its stage there when it has one. */
function ListChipBadge({ chip }: { chip: ListChip }) {
  return (
    <span
      className="o-crm-tag"
      style={cssVars({ "--tag": LIST_TONE[chip.color] })}
    >
      <span aria-hidden className="o-crm-tag-dot" />
      <span className="o-crm-tag-name">
        {chip.name}
        {chip.stage ? (
          <span className="o-crm-tag-stage"> · {chip.stage}</span>
        ) : null}
      </span>
    </span>
  );
}

/** A record its list should follow up with: warn text, as the sidebar's. */
export function DueBadge() {
  return (
    <span className="o-crm-due">
      <AlarmIcon aria-hidden />
      Due
    </span>
  );
}

/**
 * The Lists column of the contacts and companies pages: the first list a
 * row is in, and how many more.
 */
export function listsColumn<TRow extends RowWithLists>(
  /** Which a narrow panel keeps first (`useFitColumns`). */
  rank: 2 | 3,
): ColumnDef<TRow> {
  return {
    id: "lists",
    header: "Lists",
    enableSorting: false,
    meta: { label: "Lists", width: 200, rank },
    cell: ({ row }) => {
      const [first, ...more] = row.original.lists;
      if (!first) return <EmptyValue />;
      return (
        <span className="o-crm-tags">
          <ListChipBadge chip={first} />
          {more.length > 0 ? (
            <span
              className="o-crm-tag-more"
              title={more.map((chip) => chip.name).join(", ")}
            >
              +{more.length}
            </span>
          ) : null}
        </span>
      );
    },
  };
}

/** The Stage column of a list with stages: each row's stage, changed in place. */
export function stageColumn<TRow extends RowWithLists>(
  list: ListSummary,
): ColumnDef<TRow> {
  return {
    id: "stage",
    header: "Stage",
    enableSorting: false,
    // Room for the stage's name, and the Due badge in a list that follows up.
    meta: {
      label: "Stage",
      width: list.followUpDays ? 180 : 152,
      rank: 1,
    },
    cell: ({ row }) => {
      const chip = row.original.lists.find(
        (candidate) => candidate.id === list.id,
      );
      return chip ? (
        <StageCell list={list} recordId={row.original.id} chip={chip} />
      ) : (
        <EmptyValue />
      );
    },
  };
}

function StageCell({
  list,
  recordId,
  chip,
}: {
  list: ListSummary;
  recordId: string;
  chip: ListChip;
}) {
  const invalidate = useInvalidateRecords();
  const move = useMutation({
    mutationFn: (stageId: string | null) =>
      setListStage({ data: { listId: list.id, ids: [recordId], stageId } }),
    onSuccess: () => invalidate(),
  });
  const items = [
    ...list.stages.map((stage) => ({ value: stage.id, label: stage.name })),
    { value: NO_STAGE, label: "No stage" },
  ];
  // The stage picked shows at once, while the move and the refetch run. The
  // picker waits for them: a second pick before then could lose to the first.
  const stageId = move.isPending ? move.variables : chip.stageId;
  return (
    // The row opens its sheet on a click; the stage picker is its own.
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- only stops the row's click
    <div
      className="o-crm-stage-cell"
      onClick={(event) => event.stopPropagation()}
    >
      <Select
        items={items}
        value={stageId ?? NO_STAGE}
        disabled={move.isPending}
        onValueChange={(value) => {
          if (value !== null) move.mutate(value === NO_STAGE ? null : value);
        }}
      >
        {/* As wide as its stage's name, so the Due badge moves no chevron. */}
        <SelectTrigger
          size="sm"
          aria-label="Stage"
          className="o-crm-stage-pick"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {chip.due ? <DueBadge /> : null}
    </div>
  );
}
