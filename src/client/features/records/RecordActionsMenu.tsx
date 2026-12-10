import { useState } from "react";
import { ConfirmAction } from "@/client/components/optic";
import {
  ArchiveIcon,
  DotsThreeIcon,
  TrashIcon,
  ArrowCounterClockwiseIcon,
} from "@phosphor-icons/react";
import { Button } from "@/client/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/client/components/ui/dropdown-menu";

/**
 * A record sheet's "more" menu: archive a live record; restore an archived
 * one, or (owners and admins) delete it forever after a confirmation that
 * says what goes with it.
 */
export function RecordActionsMenu({
  name,
  archived,
  canPurge,
  consequence,
  pending,
  onArchive,
  onRestore,
  onPurge,
}: {
  name: string;
  archived: boolean;
  canPurge: boolean;
  /** What deleting it forever takes with it. */
  consequence: string;
  pending: boolean;
  onArchive: () => void;
  onRestore: () => void;
  onPurge: () => void;
}) {
  const [confirming, setConfirming] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`More actions for ${name}`}
              pending={pending}
            />
          }
        >
          {pending ? null : <DotsThreeIcon />}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-48">
          {archived ? (
            <>
              <DropdownMenuItem onClick={onRestore}>
                <ArrowCounterClockwiseIcon />
                Restore
              </DropdownMenuItem>
              {canPurge ? (
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => setConfirming(true)}
                >
                  <TrashIcon />
                  Delete forever
                </DropdownMenuItem>
              ) : null}
            </>
          ) : (
            <DropdownMenuItem onClick={onArchive}>
              <ArchiveIcon />
              Archive
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {confirming ? (
        <ConfirmAction
          title={`Delete ${name} forever?`}
          confirmLabel="Delete forever"
          onConfirm={() => {
            setConfirming(false);
            onPurge();
          }}
          onClose={() => setConfirming(false)}
        >
          {consequence}
        </ConfirmAction>
      ) : null}
    </>
  );
}
