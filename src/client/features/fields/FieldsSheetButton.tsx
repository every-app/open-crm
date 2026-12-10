import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { GearSixIcon } from "@phosphor-icons/react";
import { Seg } from "@/client/components/optic";
import { Button } from "@/client/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/client/components/ui/sheet";
import { FieldDetails } from "@/client/features/fields/FieldDetails";
import { FieldEditor } from "@/client/features/fields/FieldEditor";
import { CloseFieldsSheet } from "@/client/features/fields/FieldSections";
import {
  ENTITY_OF_KIND,
  fieldsQueryOptions,
} from "@/client/features/fields/fieldQueries";
import { FieldsList } from "@/client/features/fields/FieldsList";
import { SHEET_TITLE } from "@/client/features/fields/fieldsCopy";
import {
  useAppSearch,
  useSetAppSearch,
} from "@/client/features/records/recordStack";
import { workspaceQueryOptions } from "@/client/features/workspace/workspaceQueries";
import { FIELD_ENTITIES, type FieldEntity } from "@/shared/crm-enums";
import { ENTITY_NOUNS } from "@/shared/fields";
import { hasOrgPermission } from "@/shared/org-permissions";

// The sheet that manages a kind of record's custom fields (and, from its
// tabs, the other kinds'), over whatever page is current. The URL names it,
// as the CRM's does: `manageFields` the kind of record ("company") and
// `manageField` the field being edited, by key, or "new".

const NEW = "new";

/** Opens the fields sheet on `entity`'s fields. */
export function useOpenFieldsSheet() {
  const setSearch = useSetAppSearch();
  return (entity: FieldEntity) =>
    setSearch({
      manageFields: ENTITY_NOUNS[entity].one,
      manageField: undefined,
    });
}

/** The settings cog of a record sheet's Details, opening the fields sheet. */
export function FieldsSheetButton({ entity }: { entity: FieldEntity }) {
  const openFieldsSheet = useOpenFieldsSheet();
  return (
    <Button
      variant="ghost"
      size="icon-xs"
      aria-label={SHEET_TITLE}
      onClick={() => openFieldsSheet(entity)}
    >
      <GearSixIcon />
    </Button>
  );
}

/**
 * The fields sheet, open while the URL names it: from a list's Columns menu
 * ("Edit fields…") or a record's Details. RecordSheetHost renders it. While
 * deals are off, their fields don't open.
 */
export function FieldsSheetHost() {
  const { manageFields: urlKind } = useAppSearch();
  const dealsEnabled =
    useQuery(workspaceQueryOptions()).data?.dealsEnabled ?? false;
  const manageFields =
    urlKind === "deal" && !dealsEnabled ? undefined : urlKind;
  const setSearch = useSetAppSearch();
  // The fields just closed stay while the sheet animates shut.
  const [shown, setShown] = useState(manageFields);
  if (manageFields && manageFields !== shown) setShown(manageFields);

  return (
    <Sheet
      open={manageFields !== undefined}
      onOpenChange={(open) => {
        if (!open)
          setSearch({ manageFields: undefined, manageField: undefined });
      }}
    >
      <SheetContent
        side="right"
        showCloseButton={false}
        className="o-crm-sheet o-crm-fields"
      >
        {shown ? <FieldsSheetBody entity={ENTITY_OF_KIND[shown]} /> : null}
      </SheetContent>
    </Sheet>
  );
}

function FieldsSheetBody({ entity }: { entity: FieldEntity }) {
  const { manageField: editing } = useAppSearch();
  const setSearch = useSetAppSearch();
  const openFieldsSheet = useOpenFieldsSheet();
  const edit = (key: string | undefined) => setSearch({ manageField: key });
  const { data: workspace } = useQuery(workspaceQueryOptions());
  const canManage = hasOrgPermission(workspace?.role ?? "", {
    field: ["manage"],
  });
  const fields = useQuery(fieldsQueryOptions(entity, true));

  const field = fields.data?.find((entry) => entry.key === editing);
  if (canManage && (editing === NEW || field)) {
    return (
      <FieldEditor
        key={editing}
        entity={entity}
        field={field}
        onDone={() => edit(undefined)}
      />
    );
  }
  // Everyone else reads it.
  if (field) {
    return <FieldDetails field={field} onDone={() => edit(undefined)} />;
  }

  return (
    <>
      <header className="o-crm-sheet-head o-crm-fields-head">
        <div className="o-crm-sheet-id">
          <SheetTitle className="o-crm-sheet-title">{SHEET_TITLE}</SheetTitle>
        </div>
        <div className="o-crm-sheet-actions">
          <CloseFieldsSheet />
        </div>
        <div className="o-crm-fields-tabs">
          <Seg<FieldEntity>
            size="sm"
            label="Fields of"
            value={entity}
            onChange={openFieldsSheet}
            options={FIELD_ENTITIES.filter(
              (option) => option !== "DEAL" || workspace?.dealsEnabled,
            ).map((option) => ({
              value: option,
              label: ENTITY_NOUNS[option].title,
            }))}
          />
        </div>
      </header>
      <FieldsList
        entity={entity}
        query={fields}
        canManage={canManage}
        onEdit={edit}
        onNew={() => edit(NEW)}
      />
    </>
  );
}
