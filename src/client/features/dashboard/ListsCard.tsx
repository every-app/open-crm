import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AlarmIcon, ListChecksIcon, PlusIcon } from "@phosphor-icons/react";
import { cn } from "cn";
import { EmptyState } from "@/client/components/EmptyState";
import { QueryError } from "@/client/components/QueryState";
import { Button } from "@/client/components/ui/button";
import { DashPanel } from "@/client/features/dashboard/parts";
import {
  DONE_STAGE_COLOR,
  DROPPED_STAGE_COLOR,
  OPEN_STAGE_COLORS,
} from "@/client/features/deals/stageColors";
import { CreateListDialog } from "@/client/features/lists/ListDialog";
import { LIST_DOT } from "@/client/features/lists/listColors";
import { listsQueryOptions } from "@/client/features/lists/listQueries";
import type { ListSummary } from "@/server/features/lists/services/ListService";

// Home's Lists: each list with how many are at each of its stages, and who
// is Due, each opening the list in the contacts or companies page. With no
// list yet, the way to make the first.

/** A list's stages in the deal stages' colours: open stages take the four
 * hues in order (a fifth starts them again), done is green, dropped grey. */
function stageColor(stage: ListSummary["stages"][number], openIndex: number) {
  if (stage.kind === "DONE") return DONE_STAGE_COLOR;
  if (stage.kind === "DROPPED") return DROPPED_STAGE_COLOR;
  return OPEN_STAGE_COLORS[openIndex % OPEN_STAGE_COLORS.length];
}

export function ListsCard({ wide = false }: { wide?: boolean }) {
  const lists = useQuery(listsQueryOptions());
  const [creating, setCreating] = useState(false);
  return (
    <DashPanel id="lists" title="Lists" wide={wide}>
      {/* A message brings its own padding, so it sits in the panel itself. */}
      {lists.isError ? (
        <QueryError
          error={lists.error}
          fallback="The lists could not be loaded."
          onRetry={() => void lists.refetch()}
          isRetrying={lists.isFetching}
        />
      ) : lists.data?.length === 0 ? (
        <EmptyState
          compact
          icon={ListChecksIcon}
          title="No lists yet"
          description="A list takes contacts or companies through stages and shows who's due a follow-up."
          action={
            <Button size="sm" onClick={() => setCreating(true)}>
              <PlusIcon data-icon="inline-start" />
              New list
            </Button>
          }
        />
      ) : (
        <div className="o-dash-body">
          {!lists.data ? (
            <div className="o-crm-timeline-loading" aria-hidden>
              <span className="o-ghost" style={{ width: "40%" }} />
              <span className="o-ghost" style={{ width: "100%" }} />
              <span className="o-ghost" style={{ width: "64%" }} />
            </div>
          ) : (
            <ul className="o-crm-dash-list">
              {lists.data.map((list) => (
                <ListRow key={list.id} list={list} />
              ))}
            </ul>
          )}
        </div>
      )}
      {creating ? (
        <CreateListDialog onClose={() => setCreating(false)} />
      ) : null}
    </DashPanel>
  );
}

function ListRow({ list }: { list: ListSummary }) {
  const to = list.entity === "CONTACT" ? "/contacts" : "/companies";
  const noun =
    list.entity === "CONTACT"
      ? list.total === 1
        ? "contact"
        : "contacts"
      : list.total === 1
        ? "company"
        : "companies";
  let openIndex = 0;
  const stages = list.stages.map((stage) => ({
    ...stage,
    color: stageColor(stage, stage.kind === "OPEN" ? openIndex++ : 0),
  }));
  return (
    <li className="o-crm-dash-list-row">
      <div className="o-crm-dash-list-head">
        <span
          aria-hidden
          className={cn("size-2 shrink-0 rounded-full", LIST_DOT[list.color])}
        />
        <Link
          to={to}
          search={{ list: list.id }}
          className="o-crm-dash-name o-crm-dash-link"
        >
          {list.name}
        </Link>
        <span className="o-crm-dash-quiet o-tnum">
          {list.total.toLocaleString()} {noun}
        </span>
        {list.due > 0 ? (
          <Link
            to={to}
            search={{ list: list.id, listDue: true }}
            className="o-crm-due o-crm-dash-due"
          >
            <AlarmIcon aria-hidden />
            {list.due.toLocaleString()} due
          </Link>
        ) : null}
      </div>
      {stages.length > 0 && list.total > 0 ? (
        <>
          <div aria-hidden className="o-crm-stage-bar">
            {stages.map((stage) =>
              stage.count > 0 ? (
                <span
                  key={stage.id}
                  className={cn("h-full", stage.color)}
                  style={{ width: `${(stage.count / list.total) * 100}%` }}
                />
              ) : null,
            )}
          </div>
          <ul className="o-crm-stage-legend">
            {stages.map((stage) => (
              <li key={stage.id}>
                <Link
                  to={to}
                  search={{ list: list.id, stage: [stage.id] }}
                  className="o-crm-stage-key"
                >
                  <span
                    aria-hidden
                    className={cn(
                      "size-1.5 shrink-0 rounded-full",
                      stage.color,
                    )}
                  />
                  {stage.name}
                  <span className="o-crm-stage-n">
                    {stage.count.toLocaleString()}
                  </span>
                </Link>
              </li>
            ))}
            {list.noStage > 0 ? (
              <li>
                No stage{" "}
                <span className="o-crm-stage-n">
                  {list.noStage.toLocaleString()}
                </span>
              </li>
            ) : null}
          </ul>
        </>
      ) : null}
    </li>
  );
}
