import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import type { SortingState } from "@tanstack/react-table";
import {
  CurrencyCircleDollarIcon,
  PlusIcon,
  UploadSimpleIcon,
} from "@phosphor-icons/react";
import { findLast } from "remeda";
import { EmptyState } from "@/client/components/EmptyState";
import {
  PageFrame,
  PageHead,
  Panel,
  SelectionDock,
} from "@/client/components/optic";
import { QueryError } from "@/client/components/QueryState";
import {
  DataTable,
  useDataTable,
  useSelectionAnchor,
} from "@/client/components/table/DataTable";
import {
  PageLink,
  TablePagination,
} from "@/client/components/table/TablePagination";
import { Button } from "@/client/components/ui/button";
import { CreateDealDialog } from "@/client/features/deals/CreateDealDialog";
import { DealBulkActions } from "@/client/features/deals/DealBulkActions";
import { dealFilters } from "@/client/features/deals/DealFilters";
import {
  DEAL_HIDDEN_COLUMNS,
  dealColumns,
} from "@/client/features/deals/dealColumns";
import { formatAmount } from "@/client/features/deals/dealFormat";
import { dealListQueryOptions } from "@/client/features/deals/dealQueries";
import {
  DEAL_FILTER_KEYS,
  dealListInput,
  dealListSearchSchema,
  type DealListSearch,
} from "@/client/features/deals/dealSearch";
import type { DealRow } from "@/client/features/deals/dealFormat";
import { useFieldColumns } from "@/client/features/fields/fieldColumns";
import { CsvMenu } from "@/client/features/csv/CsvMenu";
import { ImportDialog } from "@/client/features/csv/ImportDialog";
import { DEAL_EXPORT } from "@/client/features/csv/exportColumns";
import { RecordListToolbar } from "@/client/features/records/RecordListToolbar";
import {
  clearedFilters,
  columnVisibility,
  isFirstRun,
  isListFiltered,
  searchFromSavedView,
  useListSelection,
} from "@/client/features/records/listSearch";
import { usePrefetchRecord } from "@/client/features/records/recordQueries";
import {
  useNewForm,
  useRecordStack,
} from "@/client/features/records/recordStack";
import { workspaceQueryOptions } from "@/client/features/workspace/workspaceQueries";
import { listDeals } from "@/serverFunctions/deals";
import { hasOrgPermission } from "@/shared/org-permissions";
import { DEAL_SORTS } from "@/types/schemas/deals";

const routeApi = getRouteApi("/_app/deals");

/**
 * /deals: the pipeline, and every deal that has closed, each in a sheet.
 * While deals are off for the workspace, a note says who can turn them on.
 */
export function DealsPage() {
  const workspace = useQuery(workspaceQueryOptions());
  if (!workspace.data) return null;
  if (!workspace.data.dealsEnabled) {
    return (
      <DealsOff
        canManage={hasOrgPermission(workspace.data.role, {
          workspace: ["manage"],
        })}
      />
    );
  }
  return <DealsList />;
}

function DealsOff({ canManage }: { canManage: boolean }) {
  return (
    <div className="o-crm-page">
      <PageFrame head={<PageHead title="Deals" />}>
        <Panel>
          <EmptyState
            size="page"
            icon={CurrencyCircleDollarIcon}
            title="Deals are off"
            description={
              canManage
                ? "Turn them on in Settings to track sales with amounts, close dates and a pipeline. Deals made before are kept."
                : "Ask an owner or admin to turn them on."
            }
            action={
              canManage ? (
                <Button nativeButton={false} render={<Link to="/settings" />}>
                  Open Settings
                </Button>
              ) : undefined
            }
          />
        </Panel>
      </PageFrame>
    </div>
  );
}

function DealsList() {
  const search = routeApi.useSearch();
  const navigate = routeApi.useNavigate();
  const setSearch = (update: Partial<DealListSearch>) =>
    void navigate({
      search: (prev) => ({ ...prev, ...update }),
      replace: true,
    });
  const { stack, open } = useRecordStack();
  const openDeal = (id: string) => open({ kind: "deal", id });

  const input = dealListInput(search);
  const prefetchRecord = usePrefetchRecord();
  const query = useQuery(dealListQueryOptions(input));
  const filters = dealFilters(search, setSearch, query.data?.facetCounts);
  const selection = useListSelection(JSON.stringify(input));
  const workspace = useQuery(workspaceQueryOptions());
  const canPurge = hasOrgPermission(workspace.data?.role ?? "", {
    record: ["purge"],
  });
  const [creating, setCreating] = useNewForm();
  const [importing, setImporting] = useState(false);

  const anchorRef = useSelectionAnchor();
  const fieldColumns = useFieldColumns<DealRow>("DEAL");
  const columns = useMemo(
    () => [
      ...dealColumns({ archived: input.archived, anchorRef }),
      ...fieldColumns,
    ],
    [input.archived, anchorRef, fieldColumns],
  );
  const sorting: SortingState = [
    { id: input.sort, desc: input.dir === "desc" },
  ];
  const visibility = columnVisibility(
    search.hide,
    DEAL_HIDDEN_COLUMNS,
    (hide) => setSearch({ hide }),
  );
  const table = useDataTable({
    data: query.data?.rows ?? [],
    columns,
    getRowId: (row) => row.id,
    state: {
      sorting,
      rowSelection: selection.rowSelection,
      columnVisibility: visibility.state,
    },
    onColumnVisibilityChange: visibility.onChange,
    manualSorting: true,
    enableSortingRemoval: false,
    onSortingChange: (updater) => {
      const [next] = typeof updater === "function" ? updater(sorting) : updater;
      const sort = DEAL_SORTS.find((key) => key === next?.id);
      if (!next || !sort) return;
      setSearch({ sort, dir: next.desc ? "desc" : "asc", page: undefined });
    },
    enableRowSelection: true,
    onRowSelectionChange: selection.onRowSelectionChange,
  });

  const newDeal = (
    <Button onClick={() => setCreating(true)}>
      <PlusIcon data-icon="inline-start" />
      New deal
    </Button>
  );
  const importCsv = (
    <Button variant="outline" onClick={() => setImporting(true)}>
      <UploadSimpleIcon data-icon="inline-start" />
      Import CSV
    </Button>
  );
  const firstRun = isFirstRun(query.data?.total, search, DEAL_FILTER_KEYS);

  return (
    <div className="o-crm-page">
      <PageFrame
        head={
          <PageHead
            title={input.archived ? "Archived deals" : "Deals"}
            actions={
              <>
                <CsvMenu
                  entity="DEAL"
                  columns={DEAL_EXPORT}
                  fetchPage={(page, pageSize) =>
                    listDeals({ data: { ...input, page, pageSize } })
                  }
                  onImport={() => setImporting(true)}
                />
                {firstRun ? null : newDeal}
              </>
            }
          />
        }
        dock={
          <SelectionDock
            count={selection.selectedIds.length}
            total={query.data?.rows.length ?? 0}
            onClear={selection.clear}
          >
            <DealBulkActions
              ids={selection.selectedIds}
              archived={input.archived}
              canPurge={canPurge}
              onDone={selection.clear}
            />
          </SelectionDock>
        }
      >
        <DataTable
          table={table}
          columnsChosen={search.hide !== undefined}
          label="Deals"
          isLoading={query.isPending}
          isFiltered={isListFiltered(search, DEAL_FILTER_KEYS)}
          onClearFilters={() => setSearch(clearedFilters(DEAL_FILTER_KEYS))}
          filteredTitle="No deals match"
          error={
            query.isError ? (
              <QueryError
                error={query.error}
                fallback="Couldn't load deals."
                onRetry={() => void query.refetch()}
                isRetrying={query.isFetching}
              />
            ) : undefined
          }
          empty={
            input.archived
              ? {
                  icon: CurrencyCircleDollarIcon,
                  title: "No archived deals",
                  description:
                    "Deals you archive wait here until you restore them.",
                }
              : {
                  icon: CurrencyCircleDollarIcon,
                  size: "page",
                  title: "No deals yet",
                  description:
                    "Add a deal for a company, with its amount and close date, or import a CSV.",
                  action: (
                    <>
                      {newDeal}
                      {importCsv}
                    </>
                  ),
                }
          }
          toolbar={
            <RecordListToolbar
              title="Deals"
              count={query.data?.total}
              entity="DEAL"
              table={table}
              search={search}
              onSearchChange={setSearch}
              onApplyView={(view) =>
                void navigate({
                  search: (prev) =>
                    searchFromSavedView(dealListSearchSchema, view, prev),
                })
              }
              placeholder="Search deals…"
              facetCounts={query.data?.facetCounts}
              filters={filters}
              filterKeys={DEAL_FILTER_KEYS}
            />
          }
          footer={
            <TablePagination
              page={input.page}
              pageSize={input.pageSize}
              totalCount={query.data?.total ?? null}
              noun={{ one: "deal", many: "deals" }}
              isLoading={query.isPlaceholderData}
              // Prev and next are links, each page a step the browser's
              // Back returns to; a page put back in range replaces its own.
              renderPageButton={PageLink}
              onPageChange={(page) =>
                setSearch({ page: page > 1 ? page : undefined })
              }
              meta={
                input.archived ? null : <PipelineSummary list={query.data} />
              }
            />
          }
          onRowClick={(row) => openDeal(row.original.id)}
          onRowHover={(row) =>
            prefetchRecord({ kind: "deal", id: row.original.id })
          }
          activeRowId={findLast(stack, (ref) => ref.kind === "deal")?.id}
        />
      </PageFrame>

      {importing ? (
        <ImportDialog entity="DEAL" onClose={() => setImporting(false)} />
      ) : null}
      {creating ? (
        <CreateDealDialog
          onClose={() => setCreating(false)}
          // Opening the record it made closes the form, in its place in history.
          onCreated={(deal) => openDeal(deal.id)}
        />
      ) : null}
    </div>
  );
}

/**
 * What the open deals in view are worth in the reporting currency, and how
 * many it leaves out because no rate converts their currency.
 */
function PipelineSummary({
  list,
}: {
  list: Awaited<ReturnType<typeof listDeals>> | undefined;
}) {
  if (!list) return null;
  const { openValue, reportingCurrency, unconverted } = list;
  if (openValue === null && unconverted.count === 0) return null;
  return (
    <span>
      <span className="o-crm-foot-strong">
        {formatAmount(openValue ?? 0, reportingCurrency)}
      </span>{" "}
      open pipeline
      {unconverted.count > 0
        ? ` · ${unconverted.count} not counted (no ${unconverted.currencies.join(", ")} rate)`
        : null}
    </span>
  );
}
