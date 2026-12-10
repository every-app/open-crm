import { useId, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QueryState } from "@/client/components/QueryState";
import {
  SettingsCard,
  SettingsRow,
  SettingsSection,
} from "@/client/components/SettingsSection";
import {
  ConfirmAction,
  DataGrid,
  type GridColumn,
} from "@/client/components/optic";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/client/components/ui/select";
import { ExchangeRates } from "@/client/features/settings/ExchangeRates";
import {
  currencySettingsQueryOptions,
  useCanManageWorkspace,
} from "@/client/features/settings/settingsQueries";
import type { CurrencySettings as Settings } from "@/server/features/currency/services/CurrencyService";
import { setReportingCurrency } from "@/serverFunctions/currency";
import { CURRENCIES, type CurrencyCode } from "@/shared/currency";

/** Settings → Currencies: what money is reported in, and how it gets there. */
export function CurrencySettings() {
  const canManage = useCanManageWorkspace();
  const query = useQuery(currencySettingsQueryOptions());

  return (
    <QueryState
      query={query}
      errorFallback="The currency settings could not be loaded."
    >
      {(settings) => (
        <>
          <ReportingCurrency
            current={settings.reportingCurrency}
            canManage={canManage}
          />
          <ExchangeRates settings={settings} canManage={canManage} />
          <CurrenciesInUse settings={settings} />
        </>
      )}
    </QueryState>
  );
}

const CURRENCY_ITEMS = CURRENCIES.map(({ code, name }) => ({
  value: code,
  label: `${code} · ${name}`,
}));

const RECONVERTS = "Changing this re-converts every deal at today's rates.";

function ReportingCurrency({
  current,
  canManage,
}: {
  current: CurrencyCode;
  canManage: boolean;
}) {
  const id = useId();
  const queryClient = useQueryClient();
  // The currency picked, until the change is confirmed or dismissed.
  const [next, setNext] = useState<CurrencyCode | null>(null);
  const mutation = useMutation({
    mutationFn: (currency: CurrencyCode) =>
      setReportingCurrency({ data: { currency } }),
    onSuccess: async (settings) => {
      // Every deal total moves, not only this page's.
      await queryClient.invalidateQueries();
      toast.success(
        `Every total is now reported in ${settings.reportingCurrency}.`,
      );
    },
    onSettled: () => setNext(null),
  });

  return (
    <SettingsSection title="Reporting currency">
      <SettingsCard>
        <SettingsRow
          label="Report totals in"
          htmlFor={id}
          description={canManage ? RECONVERTS : undefined}
        >
          <Select
            items={CURRENCY_ITEMS}
            value={current}
            disabled={!canManage}
            onValueChange={(value) => {
              if (value && value !== current) setNext(value);
            }}
          >
            <SelectTrigger id={id} className="o-crm-ws-select o-crm-ws-wide">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CURRENCY_ITEMS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingsRow>
      </SettingsCard>
      {next ? (
        <ConfirmAction
          tone="default"
          title={`Report totals in ${next}?`}
          confirmLabel={`Report in ${next}`}
          pending={mutation.isPending}
          onClose={() => setNext(null)}
          onConfirm={() => mutation.mutate(next)}
        >
          {RECONVERTS}
        </ConfirmAction>
      ) : null}
    </SettingsSection>
  );
}

type InUse = Settings["inUse"][number];

function CurrenciesInUse({ settings }: { settings: Settings }) {
  const { unconverted, inUse, reportingCurrency } = settings;
  if (inUse.length === 0) return null;
  const deals = `${unconverted.count} ${unconverted.count === 1 ? "deal" : "deals"}`;
  const columns: GridColumn<InUse>[] = [
    {
      id: "currency",
      header: "Currency",
      width: "minmax(180px, 1fr)",
      cell: (row) => (
        <span>
          <span className="o-crm-strong">{row.currency}</span>
          <span className="o-ws-muted">
            {row.name ? ` · ${row.name}` : ""}
            {row.currency === reportingCurrency ? " · reporting currency" : ""}
          </span>
        </span>
      ),
    },
    {
      id: "deals",
      header: "Deals",
      width: "88px",
      align: "end",
      cell: (row) => row.deals.toLocaleString("en-US"),
    },
    {
      id: "convertible",
      header: "Convertible",
      width: "112px",
      align: "end",
      cell: (row) =>
        row.convertible ? (
          <span className="o-ws-muted">Yes</span>
        ) : (
          <span className="o-ws-status" data-tone="bad">
            No rate
          </span>
        ),
    },
  ];

  return (
    <SettingsSection
      title="Currencies in use"
      description={
        unconverted.count === 0
          ? undefined
          : `${deals} cannot be converted, so ${unconverted.count === 1 ? "it is" : "they are"} left out of every total.`
      }
    >
      <SettingsCard flush>
        <DataGrid
          label="Currencies in use"
          columns={columns}
          rows={inUse}
          getRowId={(row) => row.currency}
        />
      </SettingsCard>
    </SettingsSection>
  );
}
