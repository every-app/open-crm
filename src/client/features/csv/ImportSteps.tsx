import { cn } from "cn";
import { DataGrid, Seg, type GridColumn } from "@/client/components/optic";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/client/components/ui/select";
import type { importRecords } from "@/serverFunctions/imports";
import type { FieldEntity } from "@/shared/crm-enums";
import type { ImportDuplicates, ImportOutcome } from "@/shared/imports";
import type { ParsedCsv } from "./csvFile";
import type { Target } from "./importMapping";

// The import dialog's steps: which field each column goes into and what
// happens to duplicates, the first rows checked, and the report at the end.

const SKIP = "__skip__";

const DUPLICATE_RULES: Record<FieldEntity, string> = {
  COMPANY: "Same domain, or same name when there's no domain.",
  CONTACT: "Same email, or same name and company when there's no email.",
  DEAL: "Same name and company.",
};

const OUTCOME_LABELS: Record<ImportOutcome, string> = {
  created: "New",
  updated: "Update",
  skipped: "Skip",
  failed: "Error",
};

const REPORT_LABELS: Record<ImportOutcome, string> = {
  created: "Added",
  updated: "Updated",
  skipped: "Skipped",
  failed: "Failed",
};

export type RowResult = Awaited<
  ReturnType<typeof importRecords>
>["results"][number];

export type Totals = Record<ImportOutcome, number>;

/** Each CSV column, its first value, and the field it goes into. */
export function ColumnMapping({
  csv,
  mapping,
  targets,
  onChange,
}: {
  csv: ParsedCsv;
  mapping: (string | null)[];
  targets: Target[];
  onChange: (mapping: (string | null)[]) => void;
}) {
  const columns: GridColumn<number>[] = [
    {
      id: "column",
      header: "Column",
      width: "minmax(120px, 1fr)",
      cell: (column) => (
        <span className="o-crm-strong">{csv.headers[column]}</span>
      ),
    },
    {
      id: "first",
      header: "First value",
      width: "minmax(120px, 1fr)",
      hideBelow: 520,
      cell: (column) => (
        <span className="o-crm-import-muted">
          {csv.rows.find((row) => row[column])?.[column] ?? "—"}
        </span>
      ),
    },
    {
      id: "target",
      header: "Import into",
      width: "232px",
      cell: (column) => (
        <TargetSelect
          label={`Import the ${csv.headers[column]} column into`}
          value={mapping[column] ?? null}
          targets={targets}
          taken={mapping}
          onChange={(target) =>
            onChange(
              mapping.map((value, index) =>
                index === column
                  ? target
                  : value === target && target !== null
                    ? null
                    : value,
              ),
            )
          }
        />
      ),
    },
  ];
  return (
    <div className="o-crm-import-box">
      <DataGrid
        label="Columns to import"
        columns={columns}
        rows={csv.headers.map((_, column) => column)}
        getRowId={(column) => `${csv.headers[column]}-${column}`}
      />
    </div>
  );
}

/** What the import did, row by row, and what to do about what it didn't. */
export function ImportReport({
  totals,
  failed,
  stoppedAt,
  error,
  total,
}: {
  totals: Totals;
  failed: number;
  /** How many rows it got through, when it stopped before the end. */
  stoppedAt: number | null;
  error: string | null;
  total: number;
}) {
  return (
    <>
      <dl className="o-crm-import-totals">
        {(["created", "updated", "skipped", "failed"] as const).map(
          (outcome) => (
            <div key={outcome}>
              <dt>{REPORT_LABELS[outcome]}</dt>
              <dd
                data-bad={outcome === "failed" && failed > 0 ? "" : undefined}
              >
                {totals[outcome].toLocaleString()}
              </dd>
            </div>
          ),
        )}
      </dl>
      {stoppedAt !== null ? (
        <p className="o-crm-import-muted">
          {error ? `${error} ` : null}
          Stopped after {stoppedAt.toLocaleString()} of {total.toLocaleString()}{" "}
          rows. Run it again with the same file; nothing is added twice.
        </p>
      ) : null}
    </>
  );
}

function TargetSelect({
  label,
  value,
  targets,
  taken,
  onChange,
}: {
  label: string;
  value: string | null;
  targets: Target[];
  taken: (string | null)[];
  onChange: (target: string | null) => void;
}) {
  const items = [
    { value: SKIP, label: "Don't import" },
    ...targets.map((target) => ({
      value: target.id,
      label: target.required ? `${target.label} (required)` : target.label,
    })),
  ];
  return (
    <Select
      items={items}
      value={value ?? SKIP}
      onValueChange={(next) => onChange(!next || next === SKIP ? null : next)}
    >
      <SelectTrigger className="o-crm-import-target" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            <span
              className={cn(
                item.value !== value &&
                  taken.includes(item.value) &&
                  "o-crm-import-muted",
              )}
            >
              {item.label}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

const DUPLICATE_OPTIONS: { value: ImportDuplicates; label: string }[] = [
  { value: "skip", label: "Skip" },
  { value: "update", label: "Update" },
];

export function ImportOptions({
  entity,
  duplicates,
  onDuplicatesChange,
}: {
  entity: FieldEntity;
  duplicates: ImportDuplicates;
  onDuplicatesChange: (value: ImportDuplicates) => void;
}) {
  return (
    <div className="o-crm-import-field">
      <div>
        <p className="o-crm-strong">Duplicates</p>
        <p className="o-crm-import-muted">{DUPLICATE_RULES[entity]}</p>
      </div>
      <div className="o-ws-fit">
        <Seg
          size="sm"
          label="Duplicates"
          value={duplicates}
          onChange={onDuplicatesChange}
          options={DUPLICATE_OPTIONS}
        />
      </div>
      {duplicates === "update" ? (
        <p className="o-crm-import-muted">Blank cells change nothing.</p>
      ) : null}
    </div>
  );
}

type PreviewRow = { line: number; values: Record<string, string> };

export function PreviewTable({
  rows,
  headers,
  results,
  error,
}: {
  rows: PreviewRow[];
  headers: Target[];
  results: RowResult[] | null;
  error: string | null;
}) {
  const shown = headers.filter((target) =>
    rows.some((row) => row.values[target.id]),
  );
  const byLine = new Map(results?.map((result) => [result.line, result]));
  const columns: GridColumn<PreviewRow>[] = [
    {
      id: "line",
      header: "Row",
      width: "56px",
      align: "end",
      cell: (row) => <span className="o-crm-import-muted">{row.line}</span>,
    },
    {
      id: "result",
      header: "Result",
      width: "minmax(120px, 200px)",
      cell: (row) => {
        const result = byLine.get(row.line);
        if (!result) return <span className="o-crm-import-muted">—</span>;
        if (result.outcome !== "failed") return OUTCOME_LABELS[result.outcome];
        return (
          <span className="o-crm-import-error">
            <span className="o-ws-status" data-tone="bad">
              {OUTCOME_LABELS[result.outcome]}
            </span>
            {result.error ? <span>{result.error}</span> : null}
          </span>
        );
      },
    },
    ...shown.map(
      (target): GridColumn<PreviewRow> => ({
        id: target.id,
        header: target.label,
        width: "minmax(120px, 1fr)",
        cell: (row) => row.values[target.id] ?? "",
      }),
    ),
  ];
  return (
    <>
      {error ? (
        <p className="o-crm-import-bad">{error}</p>
      ) : results ? null : (
        <p className="o-crm-import-muted">Checking…</p>
      )}
      <div className="o-crm-import-box">
        <DataGrid
          label="The first rows, as they would import"
          columns={columns}
          rows={rows}
          getRowId={(row) => String(row.line)}
        />
      </div>
    </>
  );
}
