import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  AlarmIcon,
  ArchiveIcon,
  ColumnsIcon,
  PencilSimpleIcon,
  TableIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { cn } from "cn";
import { ConfirmAction, Seg, useLozenge } from "@/client/components/optic";
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/client/components/ui/dropdown-menu";
import { EditListDialog } from "@/client/features/lists/ListDialog";
import { LIST_DOT } from "@/client/features/lists/listColors";
import { useInvalidateRecords } from "@/client/features/records/recordQueries";
import type { ListSummary } from "@/server/features/lists/services/ListService";
import { deleteList, updateList } from "@/serverFunctions/lists";
import { NO_STAGE } from "@/types/schemas/records";

// A list opened in the contacts or companies page (`?list=`): its title, its
// items in the page's ⋯ menu, its stages as tabs with counts, and the Due
// toggle (its board is ListBoard).

/** The list's title, with its color. */
export function ListTitle({ list }: { list: ListSummary }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        aria-hidden
        className={cn("size-3 shrink-0 rounded-full", LIST_DOT[list.color])}
      />
      {list.name}
    </span>
  );
}

const noun = (list: ListSummary, count: number) =>
  list.entity === "CONTACT"
    ? count === 1
      ? "person"
      : "people"
    : count === 1
      ? "company"
      : "companies";

/** Under the title: what the list is for, in its own words. */
export function ListDescription({ list }: { list: ListSummary }) {
  return list.description;
}

const pageOf = (list: ListSummary) =>
  list.entity === "CONTACT" ? "/contacts" : "/companies";

/**
 * The open list's part of the page's ⋯ menu: edit it and its stages,
 * archive it (with an Undo on the toast), delete it. `items` go in the menu
 * and `dialogs` beside it; both are null with no list open.
 */
export function useListMenu(list: ListSummary | undefined, canDelete: boolean) {
  const navigate = useNavigate();
  const invalidate = useInvalidateRecords();
  // The dialog open, and the list it is open on: the menu outlives the list.
  const [dialog, setDialog] = useState<{
    kind: "edit" | "delete";
    listId: string;
  }>();
  const leave = (from: ListSummary) =>
    void navigate({ to: pageOf(from), search: {} });
  const restore = useMutation({
    mutationFn: (archived: ListSummary) =>
      updateList({ data: { id: archived.id, archived: false } }),
    onSuccess: async (_, archived) => {
      await invalidate();
      void navigate({ to: pageOf(archived), search: { list: archived.id } });
    },
  });
  const archive = useMutation({
    mutationFn: (live: ListSummary) =>
      updateList({ data: { id: live.id, archived: true } }),
    onSuccess: async (_, live) => {
      await invalidate();
      // Undo is the only way back: no screen lists archived lists.
      toast.success(`${live.name} archived.`, {
        duration: 10_000,
        action: { label: "Undo", onClick: () => restore.mutate(live) },
      });
      leave(live);
    },
  });
  const remove = useMutation({
    mutationFn: (gone: ListSummary) => deleteList({ data: { id: gone.id } }),
    onSuccess: async (_, gone) => {
      await invalidate();
      toast.success(`${gone.name} deleted.`);
      leave(gone);
    },
  });
  if (!list) return { items: null, dialogs: null };
  const open = dialog?.listId === list.id ? dialog.kind : undefined;
  return {
    items: (
      <>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => setDialog({ kind: "edit", listId: list.id })}
        >
          <PencilSimpleIcon />
          Edit list and stages
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => archive.mutate(list)}>
          <ArchiveIcon />
          Archive list
        </DropdownMenuItem>
        {canDelete ? (
          <DropdownMenuItem
            variant="destructive"
            onClick={() => setDialog({ kind: "delete", listId: list.id })}
          >
            <TrashIcon />
            Delete list
          </DropdownMenuItem>
        ) : null}
      </>
    ),
    dialogs: (
      <>
        {open === "edit" ? (
          <EditListDialog list={list} onClose={() => setDialog(undefined)} />
        ) : null}
        {open === "delete" ? (
          <ConfirmAction
            title={`Delete ${list.name}?`}
            confirmLabel="Delete list"
            pending={remove.isPending}
            onConfirm={() => remove.mutate(list)}
            onClose={() => setDialog(undefined)}
          >
            The list and everyone's stage in it go. The {noun(list, 2)} stay,
            and so do the stage changes on their timelines.
          </ConfirmAction>
        ) : null}
      </>
    ),
  };
}

type ListViewMode = "table" | "board";

/**
 * Under the page head: the list's stages as tabs (each with how many of the
 * list are at it), the Due toggle, and Table or Board. Nothing for a list
 * with neither stages nor a follow-up.
 */
export function ListBar({
  list,
  stage,
  due,
  view,
  onChange,
}: {
  list: ListSummary;
  /** The stage filter: stage ids, NO_STAGE for none. */
  stage: string[];
  due: boolean;
  view: ListViewMode;
  onChange: (update: {
    stage?: string[];
    listDue?: boolean;
    view?: "board";
  }) => void;
}) {
  const hasStages = list.stages.length > 0;
  if (!hasStages && !list.followUpDays) return null;
  return (
    <div className="o-crm-listbar">
      {hasStages && view === "table" ? (
        <StageTabs list={list} stage={stage} onChange={onChange} />
      ) : (
        <span className="o-grow" />
      )}
      <div className="o-crm-listbar-end">
        {list.followUpDays ? (
          <button
            type="button"
            className="o-btn o-btn-secondary o-sm o-crm-toggle"
            aria-pressed={due}
            onClick={() => onChange({ listDue: due ? undefined : true })}
          >
            <AlarmIcon aria-hidden />
            Due
            <span className="o-crm-tab-count">{list.due}</span>
          </button>
        ) : null}
        {hasStages ? (
          <Seg<ListViewMode>
            size="sm"
            label="View"
            value={view}
            onChange={(next) =>
              onChange({
                view: next === "board" ? "board" : undefined,
                stage: undefined,
              })
            }
            options={[
              {
                value: "table",
                label: (
                  <span className="o-crm-seg-label">
                    <TableIcon aria-hidden />
                    Table
                  </span>
                ),
              },
              {
                value: "board",
                label: (
                  <span className="o-crm-seg-label">
                    <ColumnsIcon aria-hidden />
                    Board
                  </span>
                ),
              },
            ]}
          />
        ) : null}
      </div>
    </div>
  );
}

/** All, then each stage, as Optic's tabs: the current one a sliding lozenge. */
function StageTabs({
  list,
  stage,
  onChange,
}: {
  list: ListSummary;
  stage: string[];
  onChange: (update: { stage?: string[] }) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const lozenge = useRef<HTMLSpanElement>(null);
  const current =
    stage.length === 1 ? stage[0] : stage.length === 0 ? "" : null;
  useLozenge(box, lozenge, current);
  const tabs = [
    { id: "", name: "All", count: list.total },
    ...list.stages.map((item) => ({
      id: item.id,
      name: item.name,
      count: item.count,
    })),
    ...(list.noStage > 0
      ? [{ id: NO_STAGE, name: "No stage", count: list.noStage }]
      : []),
  ];
  return (
    <div
      ref={box}
      role="tablist"
      aria-label="Stages"
      className="o-tabs o-crm-stages"
    >
      <span ref={lozenge} className="o-lz o-thick o-cast" aria-hidden />
      {tabs.map((tab) => {
        const active = current === tab.id;
        return (
          <div
            key={tab.id || "all"}
            className="o-tab"
            data-active={active ? "" : undefined}
            data-lz-on={active ? "" : undefined}
          >
            <button
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() =>
                onChange({
                  stage: active || !tab.id ? undefined : [tab.id],
                })
              }
            >
              <span className="o-tab-label">{tab.name}</span>
              <span className="o-crm-tab-count">{tab.count}</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
