// The workspace page frame, its section tabs and the tinted note, copied from
// OpenSEO (every-app/private-open-seo, src/client/features/settings/optic/
// layout.tsx) at bc69d61b17e9894445cfccedd7fc14d402431b32; keep in step with
// it. The CRM's sections and rows are in SettingsSection.tsx.
import { useRef, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import { CheckCircleIcon, InfoIcon, WarningIcon } from "@phosphor-icons/react";
import { cn } from "cn";
import { PageFrame, PageHead, useLozenge } from "@/client/components/optic";

/**
 * A workspace page: the Optic frame, the shared page head (title, one line of
 * description, actions), an optional section nav under it, then the panels.
 * Settings-type pages keep a readable column width.
 */
export function WorkspacePage({
  title,
  parent,
  meta,
  nav,
  children,
}: {
  title: string;
  /** For a page inside another (a connection's page): the breadcrumb links
   *  before the title, as in PageHead. */
  parent?: ReactNode;
  /** Beside a breadcrumbed title: its status. */
  meta?: ReactNode;
  /** A `NavSeg` of the page's sections. */
  nav?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="o-area-workspace">
      <PageFrame
        head={
          <div className="o-ws-top">
            <PageHead parent={parent} title={title} meta={meta} />
            {nav}
          </div>
        }
      >
        {children}
      </PageFrame>
    </div>
  );
}

/**
 * Section tabs that are routes: a recessed well with the glass lozenge under
 * the active link. Children are router `Link`s that set `data-lz-on` through
 * `activeProps`.
 */
export function NavSeg({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  const box = useRef<HTMLElement>(null);
  const lz = useRef<HTMLSpanElement>(null);
  const href = useRouterState({ select: (state) => state.location.href });
  useLozenge(box, lz, href);
  return (
    <nav ref={box} aria-label={label} className="o-seg o-ws-nav">
      <span ref={lz} className="o-lz o-thick o-cast" aria-hidden />
      {children}
    </nav>
  );
}

/** Props for a `Link` inside `NavSeg`: marks the active one for the lozenge. */
export const navLinkActive = {
  "data-lz-on": "",
  "aria-current": "page",
} as const;

/** A tinted line inside a section: warn, bad, ok or info. */
export function Note({
  tone = "info",
  children,
  action,
}: {
  tone?: "info" | "warn" | "bad" | "ok";
  children: ReactNode;
  action?: ReactNode;
}) {
  const Icon =
    tone === "ok" ? CheckCircleIcon : tone === "info" ? InfoIcon : WarningIcon;
  return (
    <div
      className={cn("o-ws-note", `o-ws-note-${tone}`)}
      role={tone === "bad" ? "alert" : undefined}
    >
      <Icon aria-hidden />
      <div className="o-ws-note-text">{children}</div>
      {action ? <div className="o-ws-note-action">{action}</div> : null}
    </div>
  );
}
