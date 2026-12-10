import { useId } from "react";
import { useQuery } from "@tanstack/react-query";
import { SignpostIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { EmptyState } from "@/client/components/EmptyState";
import { QueryState } from "@/client/components/QueryState";
import {
  SettingsCard,
  SettingsRow,
  SettingsSection,
} from "@/client/components/SettingsSection";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/client/components/ui/select";
import { DataGrid, Switch, type GridColumn } from "@/client/components/optic";
import {
  trafficSourcesQueryOptions,
  useTrackingMutation,
} from "@/client/features/tracking/trackingQueries";
import type { TrackingSettings } from "@/server/features/tracking/services/TrackingSettingsService";
import {
  type getTrafficSources,
  setTrackingCookieLifetime,
  setTrackingFlag,
} from "@/serverFunctions/tracking";
import { COOKIE_LIFETIMES, type TrackingFlag } from "@/shared/tracking";

/** One tracking setting as a settings row with its switch. */
export function SwitchRow({
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();
  return (
    <SettingsRow label={label} htmlFor={id} description={hint}>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
      />
    </SettingsRow>
  );
}

/** The rules, which name the domains as above or below them on the page. */
function rules(where: "above" | "below") {
  return [
    { flag: "crossDomain", label: "Automatic cross-domain linking" },
    { flag: "limitToDomains", label: `Limit tracking to the domains ${where}` },
  ] as const;
}

const COOKIE_SWITCHES = [
  { flag: "cookieSubdomains", label: "Limit cookies to subdomains" },
  { flag: "secureCookies", label: "Use secure cookies only" },
  { flag: "honourDnt", label: "Honour Do Not Track" },
] as const;

function useSetFlag() {
  return useTrackingMutation(
    (input: { flag: TrackingFlag; enabled: boolean }) =>
      setTrackingFlag({ data: input }),
  );
}

/**
 * Where the script may run, and how it follows a visitor. Until tracking is
 * ready the domains come first on the page, as adding one is the first step.
 */
export function TrackingRules({
  settings,
  canManage,
}: {
  settings: TrackingSettings;
  canManage: boolean;
}) {
  const setFlag = useSetFlag();
  return (
    <SettingsSection title="Tracking rules">
      <SettingsCard>
        {rules(settings.ready ? "below" : "above").map((rule) => (
          <SwitchRow
            key={rule.flag}
            label={rule.label}
            checked={settings[rule.flag]}
            disabled={!canManage || setFlag.isPending}
            onChange={(enabled) => setFlag.mutate({ flag: rule.flag, enabled })}
          />
        ))}
      </SettingsCard>
    </SettingsSection>
  );
}

const LIFETIME_ITEMS = COOKIE_LIFETIMES.map(({ days, label }) => ({
  value: String(days),
  label,
}));

/** How a returning visitor is recognised. */
export function TrackingCookies({
  settings,
  canManage,
}: {
  settings: TrackingSettings;
  canManage: boolean;
}) {
  const lifetimeId = useId();
  const setFlag = useSetFlag();
  const setLifetime = useTrackingMutation(
    (days: number) => setTrackingCookieLifetime({ data: { days } }),
    () => toast.success("Cookie lifetime saved."),
  );
  const busy = !canManage || setFlag.isPending || setLifetime.isPending;
  return (
    <SettingsSection title="Cookies">
      <SettingsCard>
        {COOKIE_SWITCHES.map((entry) => (
          <SwitchRow
            key={entry.flag}
            label={entry.label}
            checked={settings[entry.flag]}
            disabled={busy}
            onChange={(enabled) =>
              setFlag.mutate({ flag: entry.flag, enabled })
            }
          />
        ))}
        <SettingsRow label="Cookie lifetime" htmlFor={lifetimeId}>
          <Select
            items={LIFETIME_ITEMS}
            value={String(settings.cookieDays)}
            disabled={busy}
            onValueChange={(value) => {
              if (value !== null) setLifetime.mutate(Number(value));
            }}
          >
            <SelectTrigger id={lifetimeId} className="o-crm-ws-select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LIFETIME_ITEMS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingsRow>
      </SettingsCard>
    </SettingsSection>
  );
}

type Source = Awaited<ReturnType<typeof getTrafficSources>>[number];

const SOURCE_COLUMNS: GridColumn<Source>[] = [
  {
    id: "source",
    header: "Source",
    width: "minmax(140px, 1fr)",
    cell: (row) => row.source,
  },
  {
    id: "medium",
    header: "Medium",
    width: "minmax(100px, 180px)",
    hideBelow: 480,
    cell: (row) => <span className="o-ws-muted">{row.medium ?? "—"}</span>,
  },
  {
    id: "views",
    header: "Page views",
    width: "104px",
    align: "end",
    cell: (row) => row.views.toLocaleString("en-US"),
  },
  {
    id: "contacts",
    header: "Contacts",
    width: "96px",
    align: "end",
    cell: (row) => row.contacts.toLocaleString("en-US"),
  },
];

/** Where visitors come from, and the contacts each source brought in. */
export function TrafficSources() {
  const query = useQuery(trafficSourcesQueryOptions());
  return (
    <SettingsSection title="Traffic sources">
      <QueryState
        query={query}
        errorFallback="The traffic sources could not be loaded."
        loading={
          <SettingsCard flush>
            <DataGrid
              label="Traffic sources"
              columns={SOURCE_COLUMNS}
              rows={[]}
              getRowId={(row) => `${row.source}|${row.medium ?? ""}`}
              loading={3}
            />
          </SettingsCard>
        }
      >
        {(sources) => (
          <SettingsCard flush>
            {sources.length === 0 ? (
              <EmptyState icon={SignpostIcon} compact title="No sources yet" />
            ) : (
              <DataGrid
                label="Traffic sources"
                columns={SOURCE_COLUMNS}
                rows={sources}
                getRowId={(row) => `${row.source}|${row.medium ?? ""}`}
              />
            )}
          </SettingsCard>
        )}
      </QueryState>
    </SettingsSection>
  );
}
