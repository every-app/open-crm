import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Btn } from "@/client/components/optic";
import { QueryState } from "@/client/components/QueryState";
import { SettingsCard, SettingsRow } from "@/client/components/SettingsSection";
import {
  ConnectedMailbox,
  useConnect,
} from "@/client/features/mailbox/ConnectedMailbox";
import {
  COPY,
  connectErrorCopy,
  mailboxState,
  type ProviderStatus,
} from "@/client/features/mailbox/connectionCopy";
import { connectionsQueryOptions } from "@/client/features/mailbox/mailboxQueries";
import { ProviderSetup } from "@/client/features/mailbox/ProviderSetup";
import { ConnectionBadge } from "@/client/features/settings/ConnectionStatus";
import { PROVIDER_LOGOS } from "@/client/features/settings/brandLogos";
import { Note, WorkspacePage } from "@/client/features/settings/layout";
import type { ConnectError, MailboxProvider } from "@/shared/mailbox";

// Settings → Connections → Google or Microsoft (the CRM's provider pages):
// the member's own mailbox, read only, or Connect, which goes through Every
// App: the gateway holds the connection. Until the gateway offers the
// provider, what an admin sets stands in for Connect.

const POLL_MS = 3000;

export function MailboxConnectionPage({
  provider,
  connected,
  error,
}: {
  provider: MailboxProvider;
  connected?: 1;
  error?: ConnectError;
}) {
  const copy = COPY[provider];
  const navigate = useNavigate();
  const query = useQuery({
    ...connectionsQueryOptions(),
    refetchInterval: (state) =>
      state.state.data?.providers.some((entry) =>
        entry.connection?.sources.some((source) => source.syncing),
      )
        ? POLL_MS
        : false,
  });
  const entry = query.data?.providers.find(
    (candidate) => candidate.provider === provider,
  );

  // A connect came back: say so once, then drop it from the address.
  useEffect(() => {
    if (!connected) return;
    toast.success(`${copy.name} connected.`);
    void navigate({ to: ".", search: {}, replace: true });
  }, [connected, copy.name, navigate]);

  return (
    <WorkspacePage
      title={copy.title}
      parent={
        <Link to="/settings/connections" className="o-crumb-link">
          Connections
        </Link>
      }
      meta={entry ? <ConnectionBadge state={mailboxState(entry)} /> : null}
    >
      <QueryState
        query={query}
        errorFallback="Your connections could not be loaded."
      >
        {() =>
          entry ? (
            <>
              {/* A connect or a reconnect that came back without it. */}
              {error ? (
                <Note tone="bad">
                  <p className="o-crm-note-title">
                    {copy.name} did not finish connecting
                  </p>
                  <p>{connectErrorCopy(provider, error)}</p>
                </Note>
              ) : null}
              {entry.connection ? (
                <ConnectedMailbox
                  status={entry}
                  connection={entry.connection}
                />
              ) : (
                <NotConnected status={entry} />
              )}
            </>
          ) : null
        }
      </QueryState>
    </WorkspacePage>
  );
}

function NotConnected({ status }: { status: ProviderStatus }) {
  const copy = COPY[status.provider];
  const Logo = PROVIDER_LOGOS[status.provider];
  const connect = useConnect(status.provider);

  if (!status.ready) return <ProviderSetup status={status} />;
  return (
    <SettingsCard>
      <SettingsRow label={copy.connect} description={copy.stored}>
        <Btn
          variant="primary"
          pending={connect.isPending}
          icon={<Logo aria-hidden />}
          onClick={() => connect.mutate()}
        >
          Connect
        </Btn>
      </SettingsRow>
    </SettingsCard>
  );
}
