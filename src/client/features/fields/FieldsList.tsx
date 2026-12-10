import {
  useMutation,
  useQueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import { PlusIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { EmptyState } from "@/client/components/EmptyState";
import { QueryError } from "@/client/components/QueryState";
import { RowActionsMenu } from "@/client/components/RowActionsMenu";
import { Button } from "@/client/components/ui/button";
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/client/components/ui/dropdown-menu";
import {
  fieldsQueryOptions,
  settleEntityFields,
} from "@/client/features/fields/fieldQueries";
import {
  ArchivedFields,
  DisclosureRow,
  SuggestedFields,
} from "@/client/features/fields/FieldsListSections";
import {
  SortableItem,
  SortableList,
} from "@/client/features/fields/SortableList";
import {
  CUSTOM_GROUP,
  EMPTY_BODY,
  EMPTY_TITLE,
  ERROR_BODY,
  ERROR_TITLE,
  FILTER_NOTE,
  MANAGE_HINT,
  NEW_FIELD,
  STANDARD_FIELDS,
  STANDARD_ROW,
  TABLE_NOTE,
} from "@/client/features/fields/fieldsCopy";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import type { Field } from "@/server/features/fields/services/fieldShape";
import { archiveField, reorderFields } from "@/serverFunctions/fields";
import type { FieldEntity } from "@/shared/crm-enums";

const ROW = "o-crm-field-row";

function summaryOf(field: Field): string {
  const parts: string[] = [];
  if (field.required) parts.push("required");
  if (field.options.length > 0) {
    parts.push(`${field.options.length} options`);
  }
  if (field.showOnTable) parts.push(TABLE_NOTE);
  if (field.showOnFilter) parts.push(FILTER_NOTE);
  return parts.join(" · ");
}

/** `fields` with the live ones in the order of `ids`, for an optimistic reorder. */
function reordered(fields: Field[], ids: string[]): Field[] {
  const byId = new Map(fields.map((field) => [field.id, field]));
  const live = ids.flatMap((id) => {
    const field = byId.get(id);
    return field ? [field] : [];
  });
  return [...live, ...fields.filter((field) => field.archived)];
}

/**
 * The fields sheet's list: the entity's standard fields, suggestions, its
 * custom fields in sheet order, and the archived ones. Each field opens.
 * Owners and admins reorder, archive, restore and delete here; everyone else
 * reads.
 */
export function FieldsList({
  entity,
  query,
  canManage,
  onEdit,
  onNew,
}: {
  entity: FieldEntity;
  query: UseQueryResult<Field[]>;
  canManage: boolean;
  onEdit: (key: string) => void;
  onNew: () => void;
}) {
  const queryClient = useQueryClient();
  const listKey = fieldsQueryOptions(entity, true).queryKey;
  const settle = () => settleEntityFields(queryClient, entity);

  const reorder = useMutation({
    mutationFn: (ids: string[]) => reorderFields({ data: { entity, ids } }),
    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData(listKey);
      if (previous) queryClient.setQueryData(listKey, reordered(previous, ids));
      return { previous };
    },
    onError: (error, _ids, context) => {
      if (context?.previous)
        queryClient.setQueryData(listKey, context.previous);
      toast.error(getStandardErrorMessage(error));
    },
    onSettled: settle,
  });
  const archive = useMutation({
    mutationFn: (id: string) => archiveField({ data: { id } }),
    onSuccess: settle,
  });
  const all = query.data ?? [];
  const live = all.filter((field) => !field.archived);
  const archived = all.filter((field) => field.archived);
  const rows = live.map((field) => {
    const content = (
      <FieldRow
        field={field}
        canManage={canManage}
        onEdit={() => onEdit(field.key)}
        onArchive={() => archive.mutate(field.id)}
      />
    );
    return canManage ? (
      <SortableItem
        key={field.id}
        id={field.id}
        label={field.label}
        className={ROW}
      >
        {content}
      </SortableItem>
    ) : (
      <li key={field.id} className={ROW}>
        {content}
      </li>
    );
  });

  return (
    <>
      <div className="o-crm-fields-scroll">
        <DisclosureRow
          title={STANDARD_ROW}
          note={String(STANDARD_FIELDS[entity].length)}
        >
          <ul className="o-crm-fields-sub">
            {STANDARD_FIELDS[entity].map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </DisclosureRow>

        {canManage && query.isSuccess ? (
          <SuggestedFields entity={entity} fields={all} onAdded={settle} />
        ) : null}

        {query.isPending ? (
          <div className="o-crm-fields-loading" aria-label="Loading">
            {[56, 72, 48].map((width) => (
              <span key={width} className="o-crm-field-row">
                <span className="o-ghost" style={{ width: `${width}%` }} />
              </span>
            ))}
          </div>
        ) : query.isError ? (
          <div className="o-crm-fields-pad">
            <QueryError
              title={ERROR_TITLE}
              error={query.error}
              fallback={ERROR_BODY}
              onRetry={() => void query.refetch()}
              isRetrying={query.isFetching}
            />
          </div>
        ) : live.length === 0 ? (
          <div className="o-crm-fields-pad">
            <EmptyState
              compact
              icon={null}
              title={EMPTY_TITLE}
              description={canManage ? EMPTY_BODY : MANAGE_HINT}
              action={
                canManage ? (
                  <Button onClick={onNew}>
                    <PlusIcon data-icon="inline-start" />
                    {NEW_FIELD}
                  </Button>
                ) : null
              }
            />
          </div>
        ) : (
          <section aria-label={CUSTOM_GROUP}>
            <div className="o-crm-fields-group">
              <h3>{CUSTOM_GROUP}</h3>
              {canManage ? null : <p>{MANAGE_HINT}</p>}
            </div>
            {canManage ? (
              <SortableList
                ids={live.map((field) => field.id)}
                onReorder={(ids) => reorder.mutate(ids)}
              >
                <ul>{rows}</ul>
              </SortableList>
            ) : (
              <ul>{rows}</ul>
            )}
          </section>
        )}

        <ArchivedFields
          entity={entity}
          fields={archived}
          canManage={canManage}
          onChanged={settle}
        />
      </div>

      {canManage && live.length > 0 ? (
        <div className="o-crm-fields-foot">
          <Button onClick={onNew}>
            <PlusIcon data-icon="inline-start" />
            {NEW_FIELD}
          </Button>
        </div>
      ) : null}
    </>
  );
}

/** A custom field's row: its label and summary, type, and actions. */
function FieldRow({
  field,
  canManage,
  onEdit,
  onArchive,
}: {
  field: Field;
  canManage: boolean;
  onEdit: () => void;
  onArchive: () => void;
}) {
  const summary = summaryOf(field);
  return (
    <>
      <button type="button" className="o-crm-field-main" onClick={onEdit}>
        <span className="o-crm-field-name">{field.label}</span>
        {summary ? (
          <span className="o-crm-field-summary">{summary}</span>
        ) : null}
      </button>
      <span className="o-crm-field-type">{field.typeLabel}</span>
      {canManage ? (
        <RowActionsMenu label={`Actions for ${field.label}`}>
          <DropdownMenuItem onClick={onEdit}>Edit</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={onArchive}>Archive</DropdownMenuItem>
        </RowActionsMenu>
      ) : null}
    </>
  );
}
