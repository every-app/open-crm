import type { ReactNode } from "react";
import { DotsThreeIcon } from "@phosphor-icons/react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/client/components/ui/dropdown-menu";

/** The kebab menu at the end of a table row. Children are `DropdownMenuItem`s. */
export function RowActionsMenu({
  label,
  children,
}: {
  /** Accessible name of the trigger, for example "Actions for Monthly check-in". */
  label: string;
  children: ReactNode;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="o-btn o-btn-quiet o-sm o-icon-btn"
        aria-label={label}
      >
        <DotsThreeIcon aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-40">
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
