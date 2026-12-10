import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  DndContext,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import type { ReactNode } from "react";
import { QueryError } from "@/client/components/QueryState";
import { useScrollEdges } from "@/client/hooks/useScrollEdges";
import { DueBadge } from "@/client/features/lists/listColumns";
import { listEntriesQueryOptions } from "@/client/features/lists/listQueries";
import { RelativeTime } from "@/client/features/records/LocalDateTime";
import { useInvalidateRecords } from "@/client/features/records/recordQueries";
import type { ListSummary } from "@/server/features/lists/services/ListService";
import { setListStage } from "@/serverFunctions/lists";
import { NO_STAGE } from "@/types/schemas/records";

/**
 * The list as a board: a column per stage (and "No stage" when anyone is at
 * none), each card a record; dragging a card to a column moves it there.
 */
export function ListBoard({
  list,
  due,
  onOpen,
}: {
  list: ListSummary;
  due: boolean;
  onOpen: (recordId: string) => void;
}) {
  const invalidate = useInvalidateRecords();
  const queryClient = useQueryClient();
  const board = listEntriesQueryOptions({
    listId: list.id,
    stage: [],
    due,
    limit: 500,
  });
  const { queryKey } = board;
  const entries = useQuery(board);
  // One key for this board's moves, to tell when the last has settled.
  const mutationKey = ["lists", "board-move", list.id];
  const setStage = (recordId: string, stageId: string | null) =>
    queryClient.setQueryData(
      queryKey,
      (loaded) =>
        loaded && {
          ...loaded,
          entries: loaded.entries.map((entry) =>
            entry.recordId === recordId ? { ...entry, stageId } : entry,
          ),
        },
    );
  const move = useMutation({
    mutationKey,
    mutationFn: (input: { recordId: string; stageId: string | null }) =>
      setListStage({
        data: {
          listId: list.id,
          ids: [input.recordId],
          stageId: input.stageId,
        },
      }),
    // The card sits in its new column at once, not after the refetch.
    onMutate: async ({ recordId, stageId }) => {
      await queryClient.cancelQueries({ queryKey });
      const from = queryClient
        .getQueryData(queryKey)
        ?.entries.find((entry) => entry.recordId === recordId)?.stageId;
      setStage(recordId, stageId);
      return { from };
    },
    // A move that failed puts its own card back. The board reads the truth
    // once no other move is on its way: a refetch before that would undo
    // the cards still moving. The refetch is not awaited, or this move would
    // still count as on its way and stop the next move's refetch.
    onSettled: (_moved, error, { recordId }, context) => {
      if (error && context?.from !== undefined) {
        setStage(recordId, context.from);
      }
      if (queryClient.isMutating({ mutationKey }) === 1) void invalidate();
    },
  });
  const { setScroller, more } = useScrollEdges();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );
  const rows = entries.data?.entries ?? [];
  const known = new Set(list.stages.map((stage) => stage.id));
  const columns = [
    ...list.stages.map((stage) => ({ id: stage.id, name: stage.name })),
    ...(rows.some((row) => !row.stageId || !known.has(row.stageId))
      ? [{ id: NO_STAGE, name: "No stage" }]
      : []),
  ];
  const columnOf = (stageId: string | null) =>
    stageId && known.has(stageId) ? stageId : NO_STAGE;
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over) return;
    const row = rows.find((candidate) => candidate.recordId === active.id);
    const to = String(over.id);
    if (!row || columnOf(row.stageId) === to) return;
    move.mutate({
      recordId: row.recordId,
      stageId: to === NO_STAGE ? null : to,
    });
  };

  if (entries.isError) {
    return (
      <QueryError
        error={entries.error}
        fallback="Couldn't load the board."
        onRetry={() => void entries.refetch()}
        isRetrying={entries.isFetching}
      />
    );
  }
  return (
    <DndContext sensors={sensors} onDragEnd={onDragEnd}>
      {/* The stages share the width; they scroll sideways when they don't
          fit, with a fade on the side there's more. */}
      <div ref={setScroller} className="o-crm-board" data-more={more}>
        {columns.map((column) => {
          const cards = rows.filter(
            (row) => columnOf(row.stageId) === column.id,
          );
          return (
            <BoardColumn
              key={column.id}
              id={column.id}
              name={column.name}
              count={cards.length}
            >
              {entries.isPending ? (
                <span className="o-ghost o-crm-card-ghost" />
              ) : (
                cards.map((card) => (
                  <BoardCard
                    key={card.entryId}
                    id={card.recordId}
                    name={card.name}
                    detail={card.detail}
                    lastActivityAt={card.lastActivityAt}
                    due={card.due}
                    onOpen={() => onOpen(card.recordId)}
                  />
                ))
              )}
            </BoardColumn>
          );
        })}
      </div>
      {entries.data && entries.data.total > rows.length ? (
        <p className="o-crm-board-note">
          Showing the {rows.length} most recently moved of {entries.data.total}.
          The table shows them all.
        </p>
      ) : null}
    </DndContext>
  );
}

function BoardColumn({
  id,
  name,
  count,
  children,
}: {
  id: string;
  name: string;
  count: number;
  children: ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    // A glass panel per stage; its cards are flat, so dragging stays smooth.
    <section
      ref={setNodeRef}
      aria-label={name}
      className="o-panel o-thick o-cast o-crm-col"
      data-over={isOver ? "" : undefined}
    >
      <h3 className="o-crm-col-head">
        <span className="o-crm-col-name">{name}</span>
        <span className="o-count">{count}</span>
      </h3>
      <div className="o-crm-cards">{children}</div>
    </section>
  );
}

function BoardCard({
  id,
  name,
  detail,
  lastActivityAt,
  due,
  onOpen,
}: {
  id: string;
  name: string;
  detail: string | null;
  lastActivityAt: string | null;
  due: boolean;
  onOpen: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id });
  return (
    <button
      ref={setNodeRef}
      type="button"
      {...attributes}
      {...listeners}
      onClick={onOpen}
      style={
        transform
          ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
          : undefined
      }
      className="o-crm-card"
      data-dragging={isDragging ? "" : undefined}
    >
      <span className="o-crm-card-name">{name}</span>
      {detail ? <span className="o-crm-card-detail">{detail}</span> : null}
      <span className="o-crm-card-foot">
        {lastActivityAt ? (
          <RelativeTime date={lastActivityAt} />
        ) : (
          <span>No activity yet</span>
        )}
        {due ? <DueBadge /> : null}
      </span>
    </button>
  );
}
