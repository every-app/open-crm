import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { sortBy } from "remeda";
import { useNavigate } from "@tanstack/react-router";
import { ArrowSquareOutIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import {
  Btn,
  btnClass,
  ConfirmAction,
  Switch,
} from "@/client/components/optic";
import {
  SettingsCard,
  SettingsRow,
  SettingsSection,
} from "@/client/components/SettingsSection";
import {
  COPY,
  REVOKED,
  SOURCES,
  type Connection,
  type ProviderStatus,
} from "@/client/features/mailbox/connectionCopy";
import { connectionsQueryOptions } from "@/client/features/mailbox/mailboxQueries";
import { ProviderSetup } from "@/client/features/mailbox/ProviderSetup";
import { RelativeTime } from "@/client/features/records/LocalDateTime";
import { DangerRow, DangerZone } from "@/client/features/settings/DangerZone";
import { Note } from "@/client/features/settings/layout";
import type { MailboxProvider, SyncSource } from "@/shared/mailbox";
import {
  checkConnectionNow,
  disconnectMailbox,
  purgeSyncedData,
  setConnectionAutoCreate,
  startConnect,
} from "@/serverFunctions/mailbox";

// A member's connected mailbox: how each source is doing, Check now, the
// auto-create switches, and in the Danger zone deleting what it brought in
// and disconnecting. Reconnect, Allow and Check now all go through the
// gateway, so while it doesn't offer the provider they give way to what an
// admin sets.

// A Google error's "Resolve" link goes to Google only.
const RESOLVE_HOSTS = [
  "console.cloud.google.com",
  "console.developers.google.com",
  "support.google.com",
  "myaccount.google.com",
];

function resolveLink(error: string): string | undefined {
  const found = error.match(/https?:\/\/[^\s)]+/)?.[0];
  if (!found) return undefined;
  try {
    const url = new URL(found);
    const allowed =
      url.protocol === "https:" &&
      RESOLVE_HOSTS.some(
        (host) => url.hostname === host || url.hostname.endsWith(`.${host}`),
      );
    return allowed ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

/** A sync error as the alert shows it: its first sentence, and where to fix it. */
function explain(provider: MailboxProvider, error: string) {
  const requiresAdmin =
    provider === "microsoft" &&
    /MailboxNotEnabledForRESTAPI|inactive|soft-deleted|on-premise/i.test(error);
  const reconnect =
    /invalid_grant|invalid.credentials|refresh.token|needs reconnecting|connect again|consent|unauthori[sz]ed|authentication|token.*expired|access.*revoked/i.test(
      error,
    );
  return {
    summary: requiresAdmin
      ? "Ask your Microsoft 365 admin to confirm this is an active Exchange Online mailbox."
      : reconnect
        ? "Reconnect your account to restore access."
        : "Try syncing again. If it still fails, check your account.",
    title: requiresAdmin
      ? "Microsoft cannot sync this mailbox"
      : reconnect
        ? "Your account needs reconnecting"
        : "Sync failed",
    url: provider === "google" ? resolveLink(error) : undefined,
    requiresAdmin,
    reconnect,
  };
}

type Source = Connection["sources"][number];

const failingSource = (source: Source) =>
  source.granted &&
  (source.status === "NEEDS_RECONNECT" || source.lastError !== null);

/** Which sources fail and why, to tell a failure Check now didn't change. */
function failureSignature(sources: readonly Source[]): string {
  return sortBy(
    sources
      .filter(failingSource)
      .map((source) => `${source.source}:${source.lastError ?? "reconnect"}`),
    (failure) => failure,
  ).join("|");
}

/** Sends the member to Every App, which connects the provider and comes back. */
export function useConnect(provider: MailboxProvider) {
  return useMutation({
    mutationFn: () => startConnect({ data: { provider } }),
    onSuccess: ({ url }) => window.location.assign(url),
  });
}

export function ConnectedMailbox({
  status,
  connection,
}: {
  status: ProviderStatus;
  connection: Connection;
}) {
  const { provider } = status;
  const copy = COPY[provider];
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const connect = useConnect(provider);
  const [confirming, setConfirming] = useState<"purge" | "revoke" | null>(null);
  // Bumped when Check now comes back with the same failure, so the alert
  // shows it heard.
  const [insistence, setInsistence] = useState(0);
  const refresh = () =>
    queryClient.invalidateQueries({
      queryKey: connectionsQueryOptions().queryKey,
    });

  const checkNow = useMutation({
    mutationFn: () => checkConnectionNow({ data: { provider } }),
    onSuccess: async () => {
      const before = failureSignature(connection.sources);
      await refresh();
      const after = queryClient
        .getQueryData(connectionsQueryOptions().queryKey)
        ?.providers.find((entry) => entry.provider === provider)
        ?.connection?.sources;
      const now = failureSignature(after ?? []);
      if (now && now === before) setInsistence((count) => count + 1);
    },
  });
  const autoCreate = useMutation({
    mutationFn: (input: { source: SyncSource; enabled: boolean }) =>
      setConnectionAutoCreate({ data: input }),
    onSettled: refresh,
  });
  const purge = useMutation({
    mutationFn: () => purgeSyncedData({ data: { provider } }),
    onSuccess: async ({ purged }) => {
      // Timelines and last-activity times moved everywhere.
      await queryClient.invalidateQueries();
      toast.success(
        purged === 1
          ? "Removed 1 synced item."
          : `Removed ${purged} synced items.`,
      );
    },
    onSettled: () => setConfirming(null),
  });
  const revoke = useMutation({
    mutationFn: () => disconnectMailbox({ data: { provider } }),
    onSuccess: async () => {
      await refresh();
      toast.success(`${copy.name} disconnected.`);
      await navigate({ to: "/settings/connections" });
    },
    onSettled: () => setConfirming(null),
  });

  const failing = connection.sources.filter(failingSource);
  const lastSyncedAt = connection.sources.reduce<string | null>(
    (latest, source) =>
      source.lastSyncedAt && (!latest || source.lastSyncedAt > latest)
        ? source.lastSyncedAt
        : latest,
    null,
  );
  const syncing = connection.sources.some((source) => source.syncing);
  const quiet = !connection.needsReconnect && failing.length === 0;
  const needsReconnect =
    connection.needsReconnect ||
    failing.some(
      (source) =>
        source.status === "NEEDS_RECONNECT" ||
        explain(provider, source.lastError ?? "").reconnect,
    );
  const requiresAdmin = failing.some(
    (source) => explain(provider, source.lastError ?? "").requiresAdmin,
  );
  const attention =
    insistence > 0 ? "animate-in fade-in-0 zoom-in-95 duration-300" : "";

  return (
    <>
      {!status.ready ? (
        <ProviderSetup status={status} variant="warning" />
      ) : connection.needsReconnect ? (
        <div key={insistence} className={attention}>
          <Note tone="bad">
            <p className="o-crm-note-title">Reconnect {copy.name}</p>
            <p>
              Connect your account again through Every App so new email and
              meetings can keep syncing.
            </p>
          </Note>
        </div>
      ) : (
        failing.map((source) => {
          const { summary, title, url } = explain(
            provider,
            source.lastError ?? `${copy.name} needs reconnecting.`,
          );
          return (
            <div key={`${source.source}-${insistence}`} className={attention}>
              <Note
                tone="bad"
                action={
                  url ? (
                    <a
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className={btnClass("secondary", "sm")}
                    >
                      Resolve
                      <ArrowSquareOutIcon aria-hidden />
                    </a>
                  ) : null
                }
              >
                <p className="o-crm-note-title">{title}</p>
                <p>{summary}</p>
                <details className="o-crm-note-more">
                  <summary>Technical details</summary>
                  <p>
                    {source.lastError ?? `${copy.name} needs reconnecting.`}
                  </p>
                </details>
              </Note>
            </div>
          );
        })
      )}
      <SettingsSection
        title={connection.accountEmail}
        description={
          quiet ? (
            lastSyncedAt ? (
              <>
                Last checked <RelativeTime date={lastSyncedAt} />
              </>
            ) : (
              "Not checked yet"
            )
          ) : undefined
        }
        action={
          <>
            {!status.ready ? null : needsReconnect ? (
              <Btn
                variant="primary"
                size="sm"
                pending={connect.isPending}
                onClick={() => connect.mutate()}
              >
                Reconnect
              </Btn>
            ) : requiresAdmin ? null : (
              <Btn
                size="sm"
                pending={checkNow.isPending || syncing}
                onClick={() => checkNow.mutate()}
              >
                {checkNow.isPending || syncing
                  ? "Checking…"
                  : failing.length
                    ? "Retry sync"
                    : "Check now"}
              </Btn>
            )}
            <a
              href={copy.manage}
              target="_blank"
              rel="noreferrer"
              className={btnClass("secondary", "sm")}
            >
              {copy.manageLabel}
              <ArrowSquareOutIcon aria-hidden />
            </a>
          </>
        }
      >
        <SettingsCard>
          {connection.sources.map((source) => {
            const sourceCopy = SOURCES[source.source];
            const id = `auto-create-${source.source}`;
            return (
              <SettingsRow
                key={source.source}
                label={sourceCopy.label}
                htmlFor={source.granted ? id : undefined}
                description={
                  source.granted ? sourceCopy.autoCreate : "Not granted"
                }
              >
                {source.granted ? (
                  <Switch
                    id={id}
                    checked={source.autoCreate}
                    disabled={autoCreate.isPending}
                    onCheckedChange={(enabled) =>
                      autoCreate.mutate({ source: source.source, enabled })
                    }
                  />
                ) : status.ready ? (
                  <Btn
                    size="sm"
                    pending={connect.isPending}
                    onClick={() => connect.mutate()}
                  >
                    Allow
                  </Btn>
                ) : null}
              </SettingsRow>
            );
          })}
        </SettingsCard>
      </SettingsSection>

      <DangerZone>
        <DangerRow
          label="Delete synced data"
          description={copy.purged}
          action="Delete"
          pending={purge.isPending}
          onClick={() => setConfirming("purge")}
        />
        <DangerRow
          label={copy.revoke}
          description={copy.stops}
          action={copy.revokeAction}
          pending={revoke.isPending}
          onClick={() => setConfirming("revoke")}
        />
      </DangerZone>

      {confirming === "purge" ? (
        <ConfirmAction
          title="Delete synced data?"
          confirmLabel="Delete"
          pending={purge.isPending}
          onConfirm={() => purge.mutate()}
          onClose={() => setConfirming(null)}
        >
          Nothing deleted here comes back.
        </ConfirmAction>
      ) : null}
      {confirming === "revoke" ? (
        <ConfirmAction
          title={`${copy.revoke}?`}
          confirmLabel={copy.revokeAction}
          pending={revoke.isPending}
          onConfirm={() => revoke.mutate()}
          onClose={() => setConfirming(null)}
        >
          {REVOKED}
        </ConfirmAction>
      ) : null}
    </>
  );
}
