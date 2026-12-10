import { useState } from "react";
import type { Table } from "@tanstack/react-table";
import {
  MagnifyingGlassIcon,
  ArchiveIcon,
  SlidersHorizontalIcon,
} from "@phosphor-icons/react";
import { useIsMobile } from "@/client/hooks/use-mobile";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/client/components/ui/sheet";
import { ColumnsMenu } from "@/client/components/table/ColumnsMenu";
import {
  FiltersMenu,
  countsFor,
  type ListFilter,
} from "@/client/components/table/FiltersMenu";
import { SortMenu } from "@/client/components/table/SortMenu";
import { Button } from "@/client/components/ui/button";
import { useDebouncedDraft } from "@/client/hooks/useDebouncedDraft";
import { useFieldFilters } from "@/client/features/fields/FieldFilterControls";
import { useOpenFieldsSheet } from "@/client/features/fields/FieldsSheetButton";
import {
  LIST_MEMBERSHIP_FILTER_KEYS,
  clearedFilters,
  savedViewOf,
  type RecordListSearch,
} from "@/client/features/records/listSearch";
import { useOwnerFilter } from "@/client/features/records/owners";
import { SavedViewsMenu } from "@/client/features/saved-views/SavedViewsMenu";
import type { FieldEntity } from "@/shared/crm-enums";
import type { SavedViewFilters } from "@/types/schemas/saved-views";
import type { FacetCounts } from "@/types/schemas/records";

// The head of a record list's panel: search and the Filter menu (archive,
// owner, the list's own filters, then its custom fields'), and the saved
// views, sort and columns on the right; under it, while any filter is set, a
// chip for each. Every change goes to the URL and takes the list back to its
// first page. The filters offer the values the list's search finds records
// for, with how many (`facetCounts`). Selected rows' actions live in the
// page's SelectionDock.

const trim = (value: string) => value.trim();

function ListSearchInput({
  value,
  placeholder,
  onCommit,
}: {
  value: string;
  placeholder: string;
  onCommit: (value: string) => void;
}) {
  // Typing stays local and reaches the URL after a pause.
  const [draft, setDraft] = useDebouncedDraft(value, onCommit, trim);
  return (
    <label className="o-field o-crm-search">
      <MagnifyingGlassIcon aria-hidden />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={draft}
        autoComplete="off"
        onChange={(event) => setDraft(event.target.value)}
      />
    </label>
  );
}

export function RecordListToolbar<TData>({
  title,
  count,
  entity,
  table,
  search,
  onSearchChange,
  onApplyView,
  placeholder,
  facetCounts,
  filters,
  filterKeys,
}: {
  /** The panel's title: what the rows are. */
  title: string;
  /** How many records the search and filters find; undefined while loading. */
  count: number | undefined;
  /** Whose custom fields the filters and the fields sheet offer. */
  entity: FieldEntity;
  table: Table<TData>;
  /** With `list` while a list is open in the page. */
  search: RecordListSearch & { list?: string };
  onSearchChange: (update: Partial<RecordListSearch>) => void;
  /** Applies a view chosen in Views. */
  onApplyView: (filters: SavedViewFilters) => void;
  placeholder: string;
  /** The list's counts of its filters' values; undefined while it loads. */
  facetCounts: FacetCounts | undefined;
  /** After the owner filter: the list's own filters. */
  filters: ListFilter[];
  /** The URL params the list filters by, its search included. */
  filterKeys: readonly string[];
}) {
  const mobile = useIsMobile();
  const openFieldsSheet = useOpenFieldsSheet();
  const owner = useOwnerFilter(
    search.owner ?? [],
    (next) =>
      onSearchChange({
        owner: next.length > 0 ? next : undefined,
        page: undefined,
      }),
    countsFor(facetCounts, "owner"),
  );
  const fieldFilters = useFieldFilters(
    entity,
    facetCounts,
    search.fields ?? {},
    (fields) =>
      onSearchChange({
        fields: Object.keys(fields).length > 0 ? fields : undefined,
        page: undefined,
      }),
  );
  const archive: ListFilter = {
    key: "archived",
    label: "Archived records",
    icon: ArchiveIcon,
    bare: true,
    single: true,
    options: [{ value: "archived", label: "Archived records" }],
    value: search.archived ? ["archived"] : [],
    onChange: (values) =>
      onSearchChange({
        archived: values.includes("archived") || undefined,
        page: undefined,
      }),
  };
  const all = [owner, ...filters, ...fieldFilters, archive];
  // Every filter, but not the search, nor an open list's stage tab and Due.
  const kept: readonly string[] = search.list
    ? ["q", ...LIST_MEMBERSHIP_FILTER_KEYS]
    : ["q"];
  const clearFilters = () =>
    onSearchChange({
      ...clearedFilters(filterKeys.filter((key) => !kept.includes(key))),
      archived: undefined,
    });
  // The saved view last applied or saved here: the one Views offers to update.
  const [lastViewId, setLastViewId] = useState<string>();
  const views = (
    <SavedViewsMenu
      entity={entity}
      current={savedViewOf(search)}
      onApply={onApplyView}
      lastViewId={lastViewId}
      onLastViewChange={setLastViewId}
      showLabel={mobile}
    />
  );

  return (
    <header className="o-res-head o-crm-toolbar">
      <h2 className="o-panel-title">
        {title}
        {count === undefined ? null : (
          <span className="o-count">{count.toLocaleString()}</span>
        )}
      </h2>
      <ListSearchInput
        value={search.q ?? ""}
        placeholder={placeholder}
        onCommit={(q) => onSearchChange({ q: q || undefined, page: undefined })}
      />
      <FiltersMenu filters={all} onClear={clearFilters} />
      <span className="o-grow" />
      {mobile ? (
        <Sheet>
          <SheetTrigger render={<Button variant="outline" size="sm" />}>
            <SlidersHorizontalIcon aria-hidden />
            View options
          </SheetTrigger>
          <SheetContent className="w-full sm:max-w-sm">
            <SheetHeader>
              <SheetTitle>View options</SheetTitle>
            </SheetHeader>
            <div className="flex flex-wrap gap-2 px-4">
              {views}
              <SortMenu table={table} showLabel />
              <ColumnsMenu
                table={table}
                onEditFields={() => openFieldsSheet(entity)}
                showLabel
              />
            </div>
          </SheetContent>
        </Sheet>
      ) : (
        <div className="o-crm-toolbar-end">
          {views}
          <SortMenu table={table} />
          <ColumnsMenu
            table={table}
            onEditFields={() => openFieldsSheet(entity)}
          />
        </div>
      )}
    </header>
  );
}
