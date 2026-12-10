import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type Row,
  type Table as TanStackTable,
  type TableOptions,
} from "@tanstack/react-table";
import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type MouseEvent,
  type MutableRefObject,
  type ReactNode,
} from "react";
import { cn } from "cn";
import { EmptyState } from "@/client/components/EmptyState";
import { ariaSort } from "@/client/components/table/SortableHeader";
import { Button } from "@/client/components/ui/button";
import { Checkbox, cssVars } from "@/client/components/optic";
import { useScrollEdges } from "@/client/hooks/useScrollEdges";
import { DroppedColumns, useFitColumns } from "./fitColumns";
import {
  applyShiftRangeSelection,
  type SelectionAnchor,
} from "./tableSelection";

type AppColumnMeta<TData> = {
  /** What the Columns menu calls it, when its header isn't plain text. */
  label?: string;
  /**
   * Its width in pixels, sized to its content: the column's grid track starts
   * there, a wider panel shares the room left over among the columns that
   * aren't `fixed`, and a narrower one drops or scrolls them rather than
   * squeeze them. Long values truncate.
   */
  width?: number;
  /** Exactly `width` wide: a date, a count, an amount, an owner. */
  fixed?: boolean;
  /**
   * Which columns a narrow panel keeps first: 1, then 2, then 3, then the
   * unranked (`useFitColumns`).
   */
  rank?: 1 | 2 | 3;
  headerClassName?: string;
  cellClassName?: string | ((row: Row<TData>) => string | undefined);
};

declare module "@tanstack/react-table" {
  interface ColumnMeta<TData, TValue> extends AppColumnMeta<TData> {
    readonly __valueType?: TValue;
  }
}

export function useDataTable<TData>(
  options: Omit<TableOptions<TData>, "getCoreRowModel">,
) {
  return useReactTable({ ...options, getCoreRowModel: getCoreRowModel() });
}

export function useSelectionAnchor(): MutableRefObject<SelectionAnchor | null> {
  return useRef<SelectionAnchor | null>(null);
}

/** The selection column: Optic's 36px checkbox track. */
const SELECT_WIDTH = 36;

export function makeSelectionColumn<TData>(
  anchorRef: MutableRefObject<SelectionAnchor | null>,
  /** Names each row checkbox for screen readers. */
  rowLabel: (row: Row<TData>) => string = () => "Select row",
): ColumnDef<TData> {
  return {
    id: "select",
    size: 32,
    enableSorting: false,
    enableHiding: false,
    meta: { width: SELECT_WIDTH },
    header: ({ table }) => {
      const all = table.getIsAllRowsSelected();
      return (
        <Checkbox
          label={all ? "Clear selection" : "Select all rows"}
          checked={all}
          // Some-selected also counts rows that can't be selected.
          indeterminate={table.getIsSomeRowsSelected() && !all}
          onChange={(checked) => table.toggleAllRowsSelected(checked)}
        />
      );
    },
    cell: ({ row, table }) => (
      <SelectionCheckbox
        row={row}
        table={table}
        anchorRef={anchorRef}
        label={rowLabel(row)}
      />
    ),
  };
}

function SelectionCheckbox<TData>({
  row,
  table,
  anchorRef,
  label,
}: {
  row: Row<TData>;
  table: TanStackTable<TData>;
  anchorRef: MutableRefObject<SelectionAnchor | null>;
  label: string;
}) {
  if (!row.getCanSelect()) return null;
  return (
    <Checkbox
      label={label}
      checked={row.getIsSelected()}
      onChange={(checked, event) => {
        // A shift+click selects the range from the last row clicked.
        if (applyShiftRangeSelection(event, row, table, anchorRef)) return;
        row.toggleSelected(checked);
      }}
    />
  );
}

/**
 * A column's grid track: its width, growing with the panel in proportion
 * unless it's `fixed`. Squeezed (a phone), the few columns left share the
 * width and truncate, never scroll.
 */
function track(
  meta: { width?: number; fixed?: boolean } | undefined,
  id: string,
  squeeze: boolean,
) {
  if (id === "select") return `${SELECT_WIDTH}px`;
  const base = meta?.width ?? 120;
  if (squeeze) return `minmax(0px, ${base}fr)`;
  return meta?.fixed ? `${base}px` : `minmax(${base}px, ${base}fr)`;
}

const GHOST_WIDTHS = [62, 48, 56, 70];

/** The frame around the rows, for table components that pass it through. */
type DataTableFrameProps = {
  /** The first load: ghost rows under the real headers, in the real tracks. */
  isLoading?: boolean;
  /** True when filters are active. An empty table then offers `onClearFilters`. */
  isFiltered?: boolean;
  onClearFilters?: () => void;
  /**
   * A load failure, for example a `QueryError`. It shows above the rows. With
   * no rows it replaces the table, so a failed load never reads as empty.
   */
  error?: ReactNode;
  /** The panel's head: `RecordListToolbar`. */
  toolbar?: ReactNode;
  /** The panel's foot: `TablePagination`. */
  footer?: ReactNode;
};

/**
 * A record list in an Optic panel: the toolbar as the panel head, the rows in
 * Optic's table grid (hairline rows, sortable headers, the open row as a
 * strip of glass), ghost rows while the first page loads, and a message when
 * there are no rows that says whether filters hide them.
 *
 * TanStack Table keeps the columns, their visibility (the Columns menu and
 * saved views), sorting and selection. The page owns that state, usually in
 * its search params, and passes it to `useDataTable` and `TablePagination`.
 *
 * Keys, as in Optic's DataGrid: arrows (or j/k) move between rows, Space
 * selects (Shift for a range), Enter opens.
 */
export function DataTable<TData>({
  table,
  label,
  isLoading = false,
  empty,
  isFiltered = false,
  filteredTitle,
  onClearFilters,
  error,
  toolbar,
  footer,
  onRowClick,
  onRowHover,
  activeRowId,
  columnsChosen = false,
}: DataTableFrameProps & {
  table: TanStackTable<TData>;
  /** The table's accessible name: "Contacts". */
  label: string;
  /** An empty table's title while filters are active. */
  filteredTitle: string;
  /**
   * Shown when there are no rows and no filters. With `size: "page"` (nothing
   * exists yet) it is the panel's only content, as Optic's first-run message.
   */
  empty: Pick<
    ComponentProps<typeof EmptyState>,
    "icon" | "title" | "description" | "action" | "size"
  >;
  /** Makes each row clickable, for example to open its details beside the table. */
  onRowClick?: (row: Row<TData>, event: MouseEvent<HTMLDivElement>) => void;
  /** A row the pointer or the keyboard is on: to prefetch what a click opens. */
  onRowHover?: (row: Row<TData>) => void;
  /** The row whose details are open: a flush strip of glass. */
  activeRowId?: string;
  /**
   * The person chose the columns (Columns, or a saved view): show them all,
   * scrolling if they don't fit, rather than drop the ones that don't.
   */
  columnsChosen?: boolean;
}) {
  const rows = table.getRowModel().rows;
  const noRows = !isLoading && rows.length === 0;
  const bodyRef = useRef<HTMLDivElement>(null);
  const [focusIndex, setFocusIndex] = useState(0);
  useEffect(() => setFocusIndex(0), [rows.length]);

  const { setPanel, squeeze, columns, dropped } = useFitColumns(
    table,
    (column) =>
      column.id === "select"
        ? SELECT_WIDTH
        : (column.columnDef.meta?.width ?? 120),
    columnsChosen,
  );
  const shown = new Set(columns.map((column) => column.id));
  const { setScroller, more } = useScrollEdges();

  const tracks = columns
    .map((column) => track(column.columnDef.meta, column.id, squeeze))
    .join(" ");
  // Wider than the panel, the table scrolls sideways inside it.
  const minWidth = squeeze
    ? 0
    : columns.reduce(
        (total, column) =>
          total +
          (column.id === "select"
            ? SELECT_WIDTH
            : (column.columnDef.meta?.width ?? 120)),
        0,
      );

  const focusRow = (index: number) => {
    const clamped = Math.max(0, Math.min(rows.length - 1, index));
    setFocusIndex(clamped);
    bodyRef.current
      ?.querySelector<HTMLElement>(`[data-row-index="${clamped}"]`)
      ?.focus();
  };

  if (noRows && !error && !isFiltered && empty.size === "page") {
    return (
      <section className="o-panel o-thick o-cast">
        <EmptyState {...empty} />
      </section>
    );
  }

  return (
    <section
      ref={setPanel}
      className="o-panel o-results o-thick o-cast o-crm-list"
    >
      <DroppedColumns value={dropped}>{toolbar}</DroppedColumns>
      {error && noRows ? (
        <div className="o-crm-list-msg">{error}</div>
      ) : error ? (
        <div className="o-crm-list-strip">{error}</div>
      ) : null}
      {error && noRows ? null : noRows ? (
        <div className="o-crm-list-msg">
          {isFiltered ? (
            <EmptyState
              kind="filtered"
              title={filteredTitle}
              action={
                onClearFilters ? (
                  <Button variant="outline" size="sm" onClick={onClearFilters}>
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <EmptyState {...empty} />
          )}
        </div>
      ) : (
        <div ref={setScroller} className="o-tbl-scroll" data-more={more}>
          <div
            className={cn("o-tbl", isLoading && "o-skeleton")}
            role="table"
            aria-label={label}
            aria-busy={isLoading || undefined}
            style={cssVars({ "--cols": tracks, "--min-w": `${minWidth}px` })}
          >
            <div className="o-thead" role="row">
              {table.getHeaderGroups().map((group) =>
                group.headers
                  .filter((header) => shown.has(header.column.id))
                  .map((header) => {
                    const def = header.column.columnDef;
                    const select = header.column.id === "select";
                    return (
                      <span
                        key={header.id}
                        role="columnheader"
                        aria-sort={ariaSort(header.column)}
                        className={cn(
                          select && "o-cell o-cb",
                          def.meta?.headerClassName,
                        )}
                      >
                        {header.isPlaceholder ? null : typeof def.header ===
                          "string" ? (
                          // A custom field's label can run past its column.
                          <span className="o-th o-static" title={def.header}>
                            {def.header}
                          </span>
                        ) : (
                          flexRender(def.header, header.getContext())
                        )}
                      </span>
                    );
                  }),
              )}
            </div>
            <div
              ref={bodyRef}
              className="o-tbody"
              role="rowgroup"
              onKeyDown={(event) => {
                if (
                  event.target instanceof HTMLButtonElement ||
                  event.target instanceof HTMLInputElement ||
                  event.target instanceof HTMLAnchorElement ||
                  (event.target instanceof HTMLElement &&
                    event.target.closest("[role=checkbox]"))
                )
                  return;
                const row = rows[focusIndex];
                if (event.key === "ArrowDown" || event.key === "j") {
                  event.preventDefault();
                  focusRow(focusIndex + 1);
                } else if (event.key === "ArrowUp" || event.key === "k") {
                  event.preventDefault();
                  focusRow(focusIndex - 1);
                } else if (event.key === " " && row?.getCanSelect()) {
                  event.preventDefault();
                  // Through the checkbox, so the row becomes where a
                  // Shift+click range starts, as a click on it would.
                  bodyRef.current
                    ?.querySelector<HTMLElement>(
                      `[data-row-index="${focusIndex}"] input[type=checkbox]`,
                    )
                    ?.click();
                } else if (event.key === "Enter" && row && onRowClick) {
                  event.preventDefault();
                  bodyRef.current
                    ?.querySelector<HTMLElement>(
                      `[data-row-index="${focusIndex}"]`,
                    )
                    ?.click();
                }
              }}
            >
              {isLoading
                ? Array.from({ length: 8 }, (_, index) => (
                    <div
                      key={index}
                      className="o-row o-row-static"
                      role="row"
                      aria-hidden
                    >
                      {columns.map((column) => (
                        <span
                          key={column.id}
                          className={cn(
                            "o-cell",
                            column.id === "select" && "o-cb",
                          )}
                        >
                          {column.id === "select" ? null : (
                            <span
                              className="o-ghost"
                              style={{
                                width: `${GHOST_WIDTHS[index % GHOST_WIDTHS.length]}%`,
                              }}
                            />
                          )}
                        </span>
                      ))}
                    </div>
                  ))
                : rows.map((row, index) => (
                    <div
                      key={row.id}
                      className={cn("o-row", !onRowClick && "o-row-static")}
                      role="row"
                      tabIndex={index === focusIndex ? 0 : -1}
                      data-row-index={index}
                      aria-current={row.id === activeRowId ? "true" : undefined}
                      aria-selected={
                        row.getCanSelect() ? row.getIsSelected() : undefined
                      }
                      data-checked={row.getIsSelected() ? "" : undefined}
                      onClick={
                        onRowClick
                          ? (event) => {
                              setFocusIndex(index);
                              onRowClick(row, event);
                            }
                          : undefined
                      }
                      onMouseEnter={
                        onRowHover ? () => onRowHover(row) : undefined
                      }
                      onFocus={onRowHover ? () => onRowHover(row) : undefined}
                    >
                      {onRowClick ? (
                        <i className="o-row-lens" aria-hidden />
                      ) : null}
                      {row
                        .getVisibleCells()
                        .filter((cell) => shown.has(cell.column.id))
                        .map((cell) => {
                          const meta =
                            cell.column.columnDef.meta?.cellClassName;
                          return (
                            <span
                              key={cell.id}
                              role="cell"
                              className={cn(
                                "o-cell",
                                cell.column.id === "select" && "o-cb",
                                typeof meta === "function" ? meta(row) : meta,
                              )}
                            >
                              {flexRender(
                                cell.column.columnDef.cell,
                                cell.getContext(),
                              )}
                            </span>
                          );
                        })}
                    </div>
                  ))}
            </div>
          </div>
        </div>
      )}
      {footer}
    </section>
  );
}
