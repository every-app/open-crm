import type { ReactNode } from "react";
import { Link, type LinkProps } from "@tanstack/react-router";
import { CaretRightIcon } from "@phosphor-icons/react";
import { cn } from "cn";

// The Overview's panels, from OpenSEO's dashboard (features/dashboard/parts).

/**
 * An overview panel: a glass slab whose head carries the title, quiet facts
 * beside it and the one action that opens the full page.
 */
export function DashPanel({
  id,
  title,
  meta,
  action,
  children,
  wide = false,
}: {
  id: string;
  title: string;
  /** Quiet, beside the title. */
  meta?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  /** Spans both columns of the overview grid. */
  wide?: boolean;
}) {
  return (
    <section
      id={id}
      className={cn("o-panel o-thick o-cast o-dash-panel", wide && "o-wide")}
      aria-labelledby={`${id}-title`}
    >
      <header className="o-dash-head">
        <h2 className="o-panel-title" id={`${id}-title`}>
          {title}
        </h2>
        {meta ? <span className="o-dash-meta">{meta}</span> : null}
        <span className="o-grow" />
        {action}
      </header>
      {children}
    </section>
  );
}

/** The action that ends a panel's head: a quiet link with a chevron. */
export function PanelLink({
  children,
  ...link
}: LinkProps & { children: ReactNode; "aria-label"?: string }) {
  return (
    <Link {...link} className="o-btn o-btn-quiet o-sm o-dash-link">
      {children}
      <CaretRightIcon aria-hidden />
    </Link>
  );
}

/** One headline number: label, value, and a quiet note under it. */
export function Stat({
  label,
  value,
  note,
}: {
  label: string;
  value: ReactNode;
  note?: ReactNode;
}) {
  return (
    <div className="o-stat">
      <dt>{label}</dt>
      <dd className="o-v">{value}</dd>
      {note ? <dd className="o-d o-crm-stat-note">{note}</dd> : null}
    </div>
  );
}
