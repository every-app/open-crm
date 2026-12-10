import { useRef, type ReactNode } from "react";
import {
  ArrowLeftIcon,
  MagnifyingGlassMinusIcon,
  XIcon,
} from "@phosphor-icons/react";
import { EmptyState } from "@/client/components/EmptyState";
import { QueryError } from "@/client/components/QueryState";
import { getErrorCode } from "@/client/lib/error-messages";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/client/components/ui/sheet";
import { RecordTimeline } from "@/client/features/activities/RecordTimeline";
import { ArchivedRecordNotice } from "./ArchivedRecordNotice";
import { useRecordStack } from "@/client/features/records/recordStack";
import type { RecordRef } from "@/shared/records";

// A record opens in a sheet over the page it was opened from
// (RecordSheetHost): a floating glass drawer, as OpenSEO's detail drawers. The
// shell is the same for companies, contacts and deals: a header with Back
// (when it sits on another record's sheet), the record's picture, name,
// status and actions, and Close; then one scroll of the record's sections
// and, under them, its timeline.

export function RecordSheet({
  open,
  onClose,
  onFocus,
  children,
}: {
  open: boolean;
  onClose: () => void;
  /** Focus moved into the sheet, as it does when the sheet opens. */
  onFocus?: () => void;
  children: ReactNode;
}) {
  // The sheet itself takes focus as it opens, not its first button: Tab
  // reaches its controls from there.
  const popup = useRef<HTMLDivElement>(null);
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <SheetContent
        ref={popup}
        initialFocus={popup}
        onFocus={onFocus}
        side="right"
        showCloseButton={false}
        className="o-crm-sheet"
      >
        {children}
      </SheetContent>
    </Sheet>
  );
}

type RecordHeader = {
  media: ReactNode;
  title: string;
  /** Under the name: the domain, location and industry, for example. */
  description?: ReactNode;
  /** A status line: "Archived". */
  note?: ReactNode;
  actions?: ReactNode;
};

const KIND_NAMES: Record<RecordRef["kind"], string> = {
  company: "Company",
  contact: "Contact",
  deal: "Deal",
};

/**
 * A record's header, sections (`children`) and timeline. `header` is
 * undefined while the record loads or when it couldn't be loaded (`error`).
 */
export function RecordSheetFrame({
  record,
  header,
  error,
  archived,
  children,
}: {
  record: RecordRef;
  header: RecordHeader | undefined;
  /** Why the record couldn't be loaded, and the way to try again. */
  error?: { error: unknown; onRetry: () => void; isRetrying: boolean };
  /** An archived record: when it was archived, and the way back. */
  archived?: { at: string; restoring: boolean; onRestore: () => void };
  children: ReactNode;
}) {
  const { stack, back, close } = useRecordStack();
  return (
    <>
      <header className="o-crm-sheet-head">
        {stack.length > 1 ? (
          <button
            type="button"
            className="o-btn o-btn-quiet o-sm o-icon-btn o-crm-sheet-back"
            aria-label="Back"
            onClick={back}
          >
            <ArrowLeftIcon aria-hidden />
          </button>
        ) : null}
        {header ? (
          header.media
        ) : error ? null : (
          <span className="o-ghost o-crm-ghost-media" />
        )}
        <div className="o-crm-sheet-id">
          <SheetTitle className="o-crm-sheet-title">
            {header ? (
              header.title
            ) : (
              <span className="sr-only">
                {error ? `The ${record.kind} could not be loaded` : "Loading"}
              </span>
            )}
          </SheetTitle>
          {header ? (
            <>
              {header.description ? (
                // One line: what it would wrap (a location, an industry) is in
                // Details too.
                <SheetDescription className="o-crm-sheet-desc">
                  {header.description}
                </SheetDescription>
              ) : null}
              {header.note ? (
                <div className="o-crm-sheet-note">{header.note}</div>
              ) : null}
            </>
          ) : error ? null : (
            <span className="o-ghost o-crm-ghost-line" />
          )}
        </div>
        <div className="o-crm-sheet-actions">
          {header?.actions ? (
            <>
              {header.actions}
              <span aria-hidden className="o-crm-sheet-sep" />
            </>
          ) : null}
          <button
            type="button"
            className="o-btn o-btn-quiet o-sm o-icon-btn"
            aria-label="Close"
            onClick={close}
          >
            <XIcon aria-hidden />
          </button>
        </div>
      </header>
      {header ? (
        <>
          {archived ? (
            <ArchivedRecordNotice
              archivedAt={archived.at}
              restoring={archived.restoring}
              onRestore={archived.onRestore}
            />
          ) : null}
          <div className="o-crm-sheet-body">
            {children}
            <RecordTimeline record={record} />
          </div>
        </>
      ) : error ? (
        getErrorCode(error.error) === "NOT_FOUND" ? (
          // Not something the person did wrong: a neutral message, flush in
          // the sheet as every message is.
          <EmptyState
            icon={MagnifyingGlassMinusIcon}
            title={`${KIND_NAMES[record.kind]} not found`}
            description="It may have been deleted, or the link is wrong."
          />
        ) : (
          <div className="o-crm-sec">
            <QueryError
              error={error.error}
              fallback={`This ${record.kind} could not be loaded.`}
              onRetry={error.onRetry}
              isRetrying={error.isRetrying}
            />
          </div>
        )
      ) : (
        <div className="o-crm-sec o-crm-sheet-loading" aria-hidden>
          {[64, 48, 72, 56, 40, 60].map((width, index) => (
            <span key={index} className="o-crm-prop">
              <span className="o-ghost" style={{ width: 64 }} />
              <span className="o-ghost" style={{ width: `${width}%` }} />
            </span>
          ))}
        </div>
      )}
    </>
  );
}

/** One section of a record's sheet, with an optional heading action. */
export function SheetSection({
  title,
  action,
  children,
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="o-crm-sec">
      {title || action ? (
        <div className="o-crm-sec-head">
          {title ? <h3 className="o-sub-title">{title}</h3> : <span />}
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

/**
 * The adds for what a record has none of yet (a list, a contact, a deal), in
 * one quiet row: each one's section shows once there is something in it.
 * Takes no room when there is nothing to add.
 */
export function SheetAdds({ children }: { children: ReactNode }) {
  return <div className="o-crm-sheet-adds">{children}</div>;
}
