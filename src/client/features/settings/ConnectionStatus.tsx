import type { ReactNode } from "react";

const STATES = {
  connected: { label: "Connected", tone: "ok" },
  attention: { label: "Needs attention", tone: "warn" },
  disconnected: { label: "Not connected", tone: undefined },
  // Nothing is wrong yet: nobody has set the provider up.
  unconfigured: { label: "Not set up", tone: undefined },
  paused: { label: "Paused", tone: undefined },
} as const;

export type ConnectionState = keyof typeof STATES;

/**
 * A connection's state, in the CRM's words ("Connected", "Not connected"…),
 * as OpenSEO's status: a dot, coloured only when it says something.
 */
export function ConnectionBadge({ state }: { state: ConnectionState }) {
  return (
    <span className="o-ws-status" data-tone={STATES[state].tone}>
      {STATES[state].label}
    </span>
  );
}

/** A section title with a status beside it. */
export function TitleWithStatus({
  children,
  status,
}: {
  children: ReactNode;
  status: ReactNode;
}) {
  return (
    <span className="o-crm-title-status">
      {children}
      {status}
    </span>
  );
}
