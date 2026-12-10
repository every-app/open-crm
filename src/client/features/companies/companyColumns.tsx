import type { MutableRefObject } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { SortableHeader } from "@/client/components/table/SortableHeader";
import { makeSelectionColumn } from "@/client/components/table/DataTable";
import type { SelectionAnchor } from "@/client/components/table/tableSelection";
import {
  location,
  type CompanyRow,
} from "@/client/features/companies/companyFormat";
import { RecordLink } from "@/client/features/records/RecordLink";
import {
  EntityLogo,
  NameCell,
  countColumn,
  dateColumn,
  ownerColumn,
  recordDateColumns,
  textColumn,
} from "@/client/features/records/cells";

/** The columns the companies list hides until the Columns menu shows them. */
export const COMPANY_HIDDEN_COLUMNS = ["location", "createdAt"];

/**
 * The companies table. Every column but the location sorts on the server;
 * the page adds the custom field columns (useFieldColumns) after these.
 */
export function companyColumns({
  archived,
  anchorRef,
}: {
  archived: boolean;
  anchorRef: MutableRefObject<SelectionAnchor | null>;
}): ColumnDef<CompanyRow>[] {
  return [
    makeSelectionColumn(anchorRef, (row) => `Select ${row.original.name}`),
    {
      id: "name",
      accessorFn: (row) => row.name,
      enableSorting: true,
      enableHiding: false,
      header: ({ column }) => (
        <SortableHeader column={column} label="Company" />
      ),
      meta: { label: "Company", width: 200 },
      cell: ({ row }) => {
        const company = row.original;
        return (
          <div className="min-w-0 space-y-0.5">
            <RecordLink
              record={{ kind: "company", id: company.id }}
              className="block"
            >
              <NameCell
                media={
                  <EntityLogo
                    src={company.iconUrl ?? company.logoUrl}
                    darkSrc={company.iconDarkUrl}
                    tone={company.iconTone}
                    name={company.name}
                    size="sm"
                  />
                }
                name={company.name}
              />
            </RecordLink>
          </div>
        );
      },
    },
    textColumn({
      id: "domain",
      header: "Domain",
      value: (row) => row.domain,
      width: 168,
      rank: 3,
      className: "text-muted-foreground",
      sortable: true,
    }),
    textColumn({
      id: "industry",
      header: "Industry",
      value: (row) => row.industry,
      width: 128,
      sortable: true,
    }),
    textColumn<CompanyRow>({
      id: "location",
      header: "Location",
      value: location,
      width: 144,
    }),
    ownerColumn(128),
    countColumn({
      id: "contacts",
      rank: 3,
      header: "Contacts",
      value: (row) => row.contactCount,
      width: 96,
    }),
    countColumn({
      id: "deals",
      rank: 3,
      header: "Open deals",
      value: (row) => row.openDealCount,
      // Room for the sort arrow beside the label.
      width: 106,
    }),
    dateColumn({
      id: "lastActivity",
      header: "Last activity",
      value: (row) => row.lastActivityAt,
      sortable: true,
      width: 112,
      rank: 2,
    }),
    ...recordDateColumns<CompanyRow>(archived),
  ];
}
