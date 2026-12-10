import { ArrowDownIcon } from "@phosphor-icons/react";
import { cn } from "cn";

type SortableColumn = {
  getIsSorted: () => false | "asc" | "desc";
  getToggleSortingHandler: () => ((event: unknown) => void) | undefined;
};

/**
 * A column header's `aria-sort`, for its header cell (where the CRM's tables
 * set it): the direction a sortable column is sorted in, else "none";
 * nothing on a column that doesn't sort.
 */
export function ariaSort(column: {
  getCanSort: () => boolean;
  getIsSorted: () => false | "asc" | "desc";
}): "ascending" | "descending" | "none" | undefined {
  if (!column.getCanSort()) return undefined;
  const sorted = column.getIsSorted();
  if (sorted === "asc") return "ascending";
  return sorted === "desc" ? "descending" : "none";
}

/**
 * A sortable column's header, as Optic draws it: the label in the header's
 * ink, an arrow that shows on hover and stays while the column is sorted
 * (flipped for ascending). Numbers and dates align to the end, arrow first.
 */
export function SortableHeader({
  column,
  label,
  align,
}: {
  column: SortableColumn;
  label: string;
  align?: "left" | "right";
}) {
  const end = align === "right";
  const sorted = column.getIsSorted();
  return (
    <button
      type="button"
      className={cn("o-th", end && "o-num")}
      data-sorted={sorted || undefined}
      onClick={column.getToggleSortingHandler()}
      aria-label={`Sort by ${label}`}
      title={label}
    >
      {end ? <ArrowDownIcon aria-hidden /> : null}
      <span className="truncate">{label}</span>
      {end ? null : <ArrowDownIcon aria-hidden />}
    </button>
  );
}
