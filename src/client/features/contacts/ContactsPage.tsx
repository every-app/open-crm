import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, getRouteApi } from "@tanstack/react-router";
import type { SortingState } from "@tanstack/react-table";
import { PlusIcon, UploadSimpleIcon, UsersIcon } from "@phosphor-icons/react";
import { difference, findLast } from "remeda";
import { toast } from "sonner";
import { PageFrame, PageHead, SelectionDock } from "@/client/components/optic";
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
import { ContactBulkActions } from "@/client/features/contacts/ContactBulkActions";
import { useContactFilters } from "@/client/features/contacts/ContactFilters";
import { CreateContactDialog } from "@/client/features/contacts/CreateContactDialog";
import {
  CONTACT_HIDDEN_COLUMNS,
  contactColumns,
} from "@/client/features/contacts/contactColumns";
import { contactListQueryOptions } from "@/client/features/contacts/contactQueries";
import type { ContactRow } from "@/client/features/contacts/contactFormat";
import {
  CONTACT_FILTER_KEYS,
  contactListInput,
  contactListSearchSchema,
  type ContactListSearch,
} from "@/client/features/contacts/contactSearch";
import { useFieldColumns } from "@/client/features/fields/fieldColumns";
import { AddMatchingToList } from "@/client/features/lists/ListActions";
import { ListBoard } from "@/client/features/lists/ListBoard";
import {
  ListBar,
  ListDescription,
  ListTitle,
} from "@/client/features/lists/ListView";
import { listsColumn, stageColumn } from "@/client/features/lists/listColumns";
import { listsQueryOptions } from "@/client/features/lists/listQueries";
import { CsvMenu } from "@/client/features/csv/CsvMenu";
import { ImportDialog } from "@/client/features/csv/ImportDialog";
import { CONTACT_EXPORT } from "@/client/features/csv/exportColumns";
import { RecordListToolbar } from "@/client/features/records/RecordListToolbar";
import {
  LIST_MEMBERSHIP_FILTER_KEYS,
  clearedFilters,
  columnVisibility,
  isFirstRun,
  isListFiltered,
  searchFromSavedView,
  useListSelection,
} from "@/client/features/records/listSearch";
import {
  useInvalidateRecords,
  usePrefetchRecord,
} from "@/client/features/records/recordQueries";
import {
  useNewForm,
  useRecordStack,
} from "@/client/features/records/recordStack";
import { workspaceQueryOptions } from "@/client/features/workspace/workspaceQueries";
import { listContacts } from "@/serverFunctions/contacts";
import { addToList } from "@/serverFunctions/lists";
import { hasOrgPermission } from "@/shared/org-permissions";
import { CONTACT_SORTS } from "@/types/schemas/contacts";

const routeApi = getRouteApi("/_app/contacts");

/** The toolbar's search and filters: not an open list's stage tab or Due. */
const TOOLBAR_FILTER_KEYS = difference(
  CONTACT_FILTER_KEYS,
  LIST_MEMBERSHIP_FILTER_KEYS,
);

/** /contacts: everyone in the pipeline, each opening in a sheet. */
export function ContactsPage() {
  const search = routeApi.useSearch();
  const navigate = routeApi.useNavigate();
  const setSearch = (update: Partial<ContactListSearch>) =>
    void navigate({
      search: (prev) => ({ ...prev, ...update }),
      replace: true,
    });
  const { stack, open } = useRecordStack();
  const openContact = (id: string) => open({ kind: "contact", id });

  const input = contactListInput(search);
  const prefetchRecord = usePrefetchRecord();
  const invalidate = useInvalidateRecords();
  const query = useQuery(contactListQueryOptions(input));
  const filters = useContactFilters(search, setSearch, query.data?.facetCounts);
  const selection = useListSelection(JSON.stringify(input));
  const workspace = useQuery(workspaceQueryOptions());
  const canPurge = hasOrgPermission(workspace.data?.role ?? "", {
    record: ["purge"],
  });
  const [creating, setCreating] = useNewForm();
  const [importing, setImporting] = useState(false);

  // A list from the sidebar (`?list=`) shows in this page, its stages and board with it.
  const lists = useQuery(listsQueryOptions());
  const openList = lists.data?.find(
    (list) => list.id === search.list && list.entity === "CONTACT",
  );
  const board = Boolean(
    openList && openList.stages.length > 0 && search.view === "board",
  );
  // What the empty table's "Clear filters" clears: in a list, as the
  // toolbar's Clear, not its stage tab or Due.
  const clearKeys = search.list ? TOOLBAR_FILTER_KEYS : CONTACT_FILTER_KEYS;

  const anchorRef = useSelectionAnchor();
  const fieldColumns = useFieldColumns<ContactRow>("CONTACT");
  const columns = useMemo(() => {
    const [select, name, ...rest] = contactColumns({
      archived: input.archived,
      anchorRef,
    });
    return [
      ...(select && name ? [select, name] : []),
      ...(openList && openList.stages.length > 0
        ? [stageColumn<ContactRow>(openList)]
        : []),
      ...rest,
      // An open list is the list every row is in: no Lists column.
      ...(openList ? [] : [listsColumn<ContactRow>(3)]),
      ...fieldColumns,
    ];
  }, [input.archived, anchorRef, fieldColumns, openList]);
  const sorting: SortingState = [
    { id: input.sort, desc: input.dir === "desc" },
  ];
  const visibility = columnVisibility(
    search.hide,
    CONTACT_HIDDEN_COLUMNS,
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
      const sort = CONTACT_SORTS.find((key) => key === next?.id);
      if (!next || !sort) return;
      setSearch({ sort, dir: next.desc ? "desc" : "asc", page: undefined });
    },
    enableRowSelection: true,
    onRowSelectionChange: selection.onRowSelectionChange,
  });

  const newContact = (
    <Button onClick={() => setCreating(true)}>
      <PlusIcon aria-hidden />
      New contact
    </Button>
  );
  const importCsv = (
    <Button variant="outline" onClick={() => setImporting(true)}>
      <UploadSimpleIcon aria-hidden />
      Import CSV
    </Button>
  );
  const rows = query.data?.rows ?? [];
  const firstRun = isFirstRun(query.data?.total, search, CONTACT_FILTER_KEYS);

  // An open list sets the title, its description and the stage bar: wait for
  // it rather than show the plain page and move once it lands.
  if (search.list && lists.isPending) return <div className="o-crm-page" />;

  return (
    <div className="o-crm-page">
      <PageFrame
        head={
          <PageHead
            title={
              openList ? (
                <ListTitle list={openList} />
              ) : input.archived ? (
                "Archived contacts"
              ) : (
                "Contacts"
              )
            }
            description={
              openList ? <ListDescription list={openList} /> : undefined
            }
            actions={
              <>
                {input.archived ? null : (
                  <AddMatchingToList
                    entity="CONTACT"
                    filters={input}
                    filtered={isListFiltered(search, TOOLBAR_FILTER_KEYS)}
                    total={query.data?.total}
                    openListId={openList?.id}
                  />
                )}
                <CsvMenu
                  entity="CONTACT"
                  columns={CONTACT_EXPORT}
                  fetchPage={(page, pageSize) =>
                    listContacts({ data: { ...input, page, pageSize } })
                  }
                  onImport={() => setImporting(true)}
                  list={openList}
                  canDeleteList={canPurge}
                />
                {firstRun ? null : newContact}
              </>
            }
          />
        }
        dock={
          board ? null : (
            <SelectionDock
              count={selection.selectedIds.length}
              total={rows.length}
              onClear={selection.clear}
            >
              <ContactBulkActions
                ids={selection.selectedIds}
                openList={openList}
                archived={input.archived}
                canPurge={canPurge}
                onDone={selection.clear}
              />
            </SelectionDock>
          )
        }
      >
        {openList ? (
          <ListBar
            list={openList}
            stage={input.listStage}
            due={input.due}
            view={board ? "board" : "table"}
            onChange={(update) =>
              setSearch({
                // The board has no toolbar: no search or filter stays set
                // where it can't be seen.
                ...(update.view
                  ? {
                      ...clearedFilters(TOOLBAR_FILTER_KEYS),
                      archived: undefined,
                    }
                  : {}),
                ...update,
                page: undefined,
              })
            }
          />
        ) : null}
        {openList && board ? (
          <ListBoard list={openList} due={input.due} onOpen={openContact} />
        ) : (
          <DataTable
            table={table}
            columnsChosen={search.hide !== undefined}
            label={openList ? openList.name : "Contacts"}
            isLoading={query.isPending}
            isFiltered={isListFiltered(search, CONTACT_FILTER_KEYS)}
            onClearFilters={
              isListFiltered(search, clearKeys)
                ? () => setSearch(clearedFilters(clearKeys))
                : undefined
            }
            filteredTitle="No contacts match"
            error={
              query.isError ? (
                <QueryError
                  error={query.error}
                  fallback="Couldn't load contacts."
                  onRetry={() => void query.refetch()}
                  isRetrying={query.isFetching}
                />
              ) : undefined
            }
            empty={
              input.archived
                ? {
                    icon: UsersIcon,
                    title: "No archived contacts",
                    description:
                      "Contacts you archive wait here until you restore them.",
                  }
                : openList
                  ? {
                      icon: UsersIcon,
                      title: "This list is empty",
                      description:
                        "Select people in Contacts and add them from Actions.",
                      action: (
                        <Button
                          variant="outline"
                          nativeButton={false}
                          render={<Link to="/contacts" />}
                        >
                          Add from Contacts
                        </Button>
                      ),
                    }
                  : {
                      icon: UsersIcon,
                      title: "No contacts yet",
                      size: "page",
                      description:
                        "Add someone or import a CSV. Connected mail and calendars can add the people you meet, from Settings → Connections.",
                      action: (
                        <>
                          {newContact}
                          {importCsv}
                        </>
                      ),
                    }
            }
            toolbar={
              <RecordListToolbar
                title="Contacts"
                count={query.data?.total}
                entity="CONTACT"
                table={table}
                search={search}
                onSearchChange={setSearch}
                onApplyView={(view) =>
                  void navigate({
                    search: (prev) =>
                      searchFromSavedView(contactListSearchSchema, view, prev),
                  })
                }
                placeholder="Search contacts…"
                facetCounts={query.data?.facetCounts}
                filters={filters}
                filterKeys={CONTACT_FILTER_KEYS}
              />
            }
            footer={
              <TablePagination
                page={input.page}
                pageSize={input.pageSize}
                totalCount={query.data?.total ?? null}
                noun={{ one: "contact", many: "contacts" }}
                isLoading={query.isPlaceholderData}
                // Prev and next are links, each page a step the browser's
                // Back returns to; a page put back in range replaces its own.
                renderPageButton={PageLink}
                onPageChange={(page) =>
                  setSearch({ page: page > 1 ? page : undefined })
                }
              />
            }
            onRowClick={(row) => openContact(row.original.id)}
            onRowHover={(row) =>
              prefetchRecord({ kind: "contact", id: row.original.id })
            }
            activeRowId={findLast(stack, (ref) => ref.kind === "contact")?.id}
          />
        )}
      </PageFrame>

      {importing ? (
        <ImportDialog entity="CONTACT" onClose={() => setImporting(false)} />
      ) : null}
      {creating ? (
        <CreateContactDialog
          onClose={() => setCreating(false)}
          // Opening the record it made closes the form, in its place in history.
          onCreated={(contact) => {
            // Made from a list, they go in it.
            if (openList)
              void addToList({
                data: { listId: openList.id, ids: [contact.id] },
              })
                .then(() => invalidate())
                .catch(() =>
                  toast.error(`Couldn't add them to ${openList.name}.`),
                );
            openContact(contact.id);
          }}
        />
      ) : null}
    </div>
  );
}
