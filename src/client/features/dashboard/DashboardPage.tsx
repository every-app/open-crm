import { useQuery } from "@tanstack/react-query";
import { Navigate, getRouteApi } from "@tanstack/react-router";
import { cn } from "cn";
import { z } from "zod";
import { PageFrame, PageHead, Seg } from "@/client/components/optic";
import { QueryError } from "@/client/components/QueryState";
import {
  DealsInProgress,
  OverdueTasks,
  RecentActivity,
} from "@/client/features/dashboard/DashboardLists";
import { ListsCard } from "@/client/features/dashboard/ListsCard";
import { listsQueryOptions } from "@/client/features/lists/listQueries";
import { SalesSummary } from "@/client/features/dashboard/SalesSummary";
import { dashboardSummaryQueryOptions } from "@/client/features/dashboard/dashboardQueries";
import { workspaceQueryOptions } from "@/client/features/workspace/workspaceQueries";
import { DASHBOARD_SCOPES } from "@/types/schemas/dashboard";

/** /: whose numbers Home shows, in the URL so a link brings it back. */
export const dashboardSearchSchema = z.object({
  scope: z.enum(DASHBOARD_SCOPES).optional().catch(undefined),
});

const routeApi = getRouteApi("/_app/overview");

const SCOPES: { value: "everyone" | "me"; label: string }[] = [
  { value: "everyone", label: "All deals" },
  { value: "me", label: "My deals" },
];

const GHOST_PANELS = [false, false, true];

/**
 * Home: what to act on today (overdue tasks and the lists), then what
 * happened last. While deals are on, the viewer's (or the team's) sales sit
 * between the two. A card with nothing to show stays out.
 */
export function DashboardPage() {
  const search = routeApi.useSearch();
  const navigate = routeApi.useNavigate();
  const workspace = useQuery(workspaceQueryOptions());
  const dealsEnabled = workspace.data?.dealsEnabled ?? false;
  // Whether deals are on and the lists decide which panels show and how tall
  // they are: the grid waits for them rather than move once they land.
  const lists = useQuery(listsQueryOptions());
  // Whose deals: everyone's while there are none to tell apart.
  const scope = dealsEnabled ? (search.scope ?? "everyone") : "everyone";
  const query = useQuery(dashboardSummaryQueryOptions(scope));
  const summary =
    workspace.isPending || lists.isPending ? undefined : query.data;
  const hasSales =
    dealsEnabled &&
    summary &&
    (summary.pipeline.count > 0 ||
      summary.performance.winRate !== null ||
      summary.wonThisMonth.count > 0 ||
      summary.wonLastMonth.count > 0 ||
      summary.trend.some((point) => point.won > 0 || point.created > 0));

  if (summary && !summary.multipleOwners && scope === "me") {
    return (
      <Navigate
        to="/overview"
        search={(prev) => ({ ...prev, scope: undefined })}
        replace
      />
    );
  }

  return (
    <div className="o-crm-page">
      <PageFrame
        head={
          <PageHead
            title="Overview"
            actions={
              dealsEnabled && summary?.multipleOwners ? (
                <Seg
                  size="sm"
                  label="Deal owner"
                  value={scope}
                  options={SCOPES}
                  onChange={(next) =>
                    void navigate({
                      search: (prev) => ({
                        ...prev,
                        scope: next === "everyone" ? undefined : next,
                      }),
                      replace: true,
                    })
                  }
                />
              ) : null
            }
          />
        }
      >
        <div className="o-area-dashboard">
          {summary ? (
            <>
              {query.isError ? (
                <QueryError
                  error={query.error}
                  fallback="The overview could not be refreshed."
                  onRetry={() => void query.refetch()}
                  isRetrying={query.isFetching}
                />
              ) : null}
              <div
                className={cn(
                  "o-dash-grid",
                  // The other scope's figures are on their way.
                  query.isPlaceholderData && "o-dash-refetch",
                )}
              >
                <OverdueTasks summary={summary} dealsEnabled={dealsEnabled} />
                <ListsCard wide={summary.overdueTasks.length === 0} />
                {hasSales ? <SalesSummary summary={summary} /> : null}
                {dealsEnabled ? <DealsInProgress summary={summary} /> : null}
                <RecentActivity summary={summary} dealsEnabled={dealsEnabled} />
              </div>
            </>
          ) : query.isError ? (
            <QueryError
              error={query.error}
              fallback="The overview could not be loaded."
              onRetry={() => void query.refetch()}
              isRetrying={query.isFetching}
              variant="page"
            />
          ) : (
            <div className="o-dash-grid" aria-busy>
              {GHOST_PANELS.map((wide, index) => (
                <section
                  key={index}
                  className={cn(
                    "o-panel o-thick o-cast o-crm-loading",
                    wide && "o-wide",
                  )}
                >
                  <span className="o-ghost" style={{ width: 120 }} />
                  <span className="o-ghost" style={{ width: "72%" }} />
                  <span className="o-ghost" style={{ width: "56%" }} />
                </section>
              ))}
            </div>
          )}
        </div>
      </PageFrame>
    </div>
  );
}
