import { createContext, useLayoutEffect, useState } from "react";
import type { Column, Table } from "@tanstack/react-table";

/** Narrower than this, a table's panel is a phone's. */
const PHONE_WIDTH = 640;
/** How far a phone's columns may squeeze below their widths, together. */
const PHONE_SQUEEZE = 1.4;
/** The panel's padding beyond the cells' own, both sides (2 × (pad − cell)). */
const PANEL_EDGE = 16;

/** Kept first: selection and unhideable columns, then rank 1, 2, 3, unranked. */
function rankOf<TData>(column: Column<TData>) {
  return column.id === "select" || column.columnDef.enableHiding === false
    ? 0
    : (column.columnDef.meta?.rank ?? 4);
}

/**
 * Columns visible in the table's state that the panel had no room for. The
 * Columns menu shows them unchecked, and checking one brings it back.
 */
export const DroppedColumns = createContext<ReadonlySet<string>>(new Set());

/**
 * The columns a record table paints at its panel's width, as DataGrid drops
 * columns rather than cut them. Until the person chooses columns (Columns,
 * or a saved view), the table keeps the selection column, the columns that
 * can't be hidden, then the ranked columns (`meta.rank`, 1 first, unranked
 * last) while they fit, and drops the rest. On a phone only ranks 1 and 2
 * are candidates, and the columns kept `squeeze` a little rather than
 * scroll. Columns the person chose all show, and the table scrolls when they
 * don't fit. `setPanel` is the panel's ref.
 */
export function useFitColumns<TData>(
  table: Table<TData>,
  widthOf: (column: Column<TData>) => number,
  chosen: boolean,
) {
  const [panel, setPanel] = useState<HTMLElement | null>(null);
  const [panelWidth, setPanelWidth] = useState(1200);
  useLayoutEffect(() => {
    if (!panel) return;
    // Measure before the first paint, so a narrow panel never paints columns
    // it then drops; the observer handles later resizes.
    setPanelWidth(panel.getBoundingClientRect().width);
    const resize = new ResizeObserver(([entry]) =>
      setPanelWidth(entry.contentRect.width),
    );
    resize.observe(panel);
    return () => resize.disconnect();
  }, [panel]);

  const visible = table.getVisibleLeafColumns();
  const phone = panelWidth < PHONE_WIDTH;
  if (chosen)
    return {
      setPanel,
      squeeze: false,
      columns: visible,
      dropped: new Set<string>(),
    };

  const kept = new Set<string>();
  let room = (panelWidth - PANEL_EDGE) * (phone ? PHONE_SQUEEZE : 1);
  const keep = (column: Column<TData>) => {
    const width = widthOf(column);
    if (width > room && kept.size > 0) return;
    kept.add(column.id);
    room -= width;
  };
  // Rank by rank, in column order within one; a phone stops after rank 2.
  for (const rank of phone ? [0, 1, 2] : [0, 1, 2, 3, 4])
    visible
      .filter((column) => rankOf(column) === rank)
      .forEach((column) => keep(column));
  return {
    setPanel,
    squeeze: phone,
    columns: visible.filter((column) => kept.has(column.id)),
    dropped: new Set(
      visible
        .filter((column) => !kept.has(column.id))
        .map((column) => column.id),
    ),
  };
}
