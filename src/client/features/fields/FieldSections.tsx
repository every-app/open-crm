import { ArrowLeftIcon, XIcon } from "@phosphor-icons/react";
import { SheetDescription, SheetTitle } from "@/client/components/ui/sheet";
import { useSetAppSearch } from "@/client/features/records/recordStack";
import { SHEET_TITLE } from "@/client/features/fields/fieldsCopy";
import type { Field } from "@/server/features/fields/services/fieldShape";
import type { FieldEntity } from "@/shared/crm-enums";
import { ENTITY_NOUNS } from "@/shared/fields";

// What a field's editor and its read-only view both show: the header, and
// how much of the field is filled.

type FieldCoverage = { filled: number; total: number };

/** Back to the fields, then the field's name and how much of it is filled. */
export function FieldHeader({
  entity,
  title,
  coverage,
  onBack,
}: {
  entity: FieldEntity;
  title: string;
  coverage: FieldCoverage | undefined;
  onBack: () => void;
}) {
  const noun = ENTITY_NOUNS[entity];
  return (
    <header className="o-crm-sheet-head">
      <button
        type="button"
        className="o-btn o-btn-quiet o-sm o-icon-btn o-crm-sheet-back"
        aria-label={`Back to ${SHEET_TITLE}`}
        onClick={onBack}
      >
        <ArrowLeftIcon aria-hidden />
      </button>
      <div className="o-crm-sheet-id">
        <SheetTitle className="o-crm-sheet-title">{title}</SheetTitle>
        <SheetDescription className="o-crm-sheet-desc">
          {coverage
            ? `${noun.title} · ${coverage.filled} of ${coverage.total} filled`
            : noun.title}
        </SheetDescription>
      </div>
      <div className="o-crm-sheet-actions">
        <CloseFieldsSheet />
      </div>
    </header>
  );
}

/** How much of the field is filled. */
export function Coverage({
  field,
  coverage,
}: {
  field: Field;
  coverage: FieldCoverage;
}) {
  const noun = ENTITY_NOUNS[field.entity];
  const left = coverage.total - coverage.filled;
  return (
    <div className="o-crm-coverage">
      <p className="o-crm-strong">
        Filled on {coverage.filled} of {coverage.total} {noun.many}
      </p>
      <p className="o-crm-import-muted">
        {left > 0 ? `${left} still to go` : "Filled on every one"}
      </p>
    </div>
  );
}

/** Closes the fields sheet, from its own header or a field's. */
export function CloseFieldsSheet() {
  const setSearch = useSetAppSearch();
  return (
    <button
      type="button"
      className="o-btn o-btn-quiet o-sm o-icon-btn"
      aria-label="Close"
      onClick={() =>
        setSearch({ manageFields: undefined, manageField: undefined })
      }
    >
      <XIcon aria-hidden />
    </button>
  );
}
