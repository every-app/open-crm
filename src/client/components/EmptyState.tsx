import type { ReactNode } from "react";
import {
  MagnifyingGlassMinusIcon,
  TrayIcon,
  WarningIcon,
  type Icon,
} from "@phosphor-icons/react";
import { SectionMessage } from "@/client/components/optic";

type EmptyStateKind = "no-data" | "filtered" | "error";

const KIND_ICONS: Record<EmptyStateKind, Icon> = {
  "no-data": TrayIcon,
  filtered: MagnifyingGlassMinusIcon,
  error: WarningIcon,
};

/**
 * Optic's message for a region with nothing in it: an icon on the title's
 * line, the title, a sentence and the action, on the panel's text edge.
 *
 * `kind` picks the default icon. Say why the region is empty: "no-data" when
 * nothing exists yet, "filtered" when filters hide every row, "error" when the
 * data failed to load. Name only filters and buttons that exist on the page.
 * `size="page"` is a page's first-run message (Optic's one first-run shape);
 * `compact` fits a small card.
 */
export function EmptyState({
  kind = "no-data",
  icon = KIND_ICONS[kind],
  title,
  description,
  action,
  size,
  compact = false,
  divider = false,
}: {
  kind?: EmptyStateKind;
  /** Pass `null` for a text-only message. */
  icon?: Icon | null;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  size?: "page";
  compact?: boolean;
  /** A hairline above, when the message follows a panel head. */
  divider?: boolean;
}) {
  return (
    <SectionMessage
      icon={icon ?? undefined}
      tone={kind === "error" ? "bad" : "neutral"}
      title={title}
      actions={action}
      size={size}
      compact={compact}
      divider={divider}
    >
      {description}
    </SectionMessage>
  );
}
