import { useMutation, useQueryClient } from "@tanstack/react-query";
import { revalidateLogic } from "@tanstack/react-form";
import { toast } from "sonner";
import { useState } from "react";
import { TrashIcon } from "@phosphor-icons/react";
import {
  Btn,
  ConfirmAction,
  DataGrid,
  type GridColumn,
} from "@/client/components/optic";
import {
  SettingsCard,
  SettingsSection,
} from "@/client/components/SettingsSection";
import { useAppForm } from "@/client/components/form/useAppForm";
import {
  getErrorCode,
  getStandardErrorMessage,
} from "@/client/lib/error-messages";
import { RelativeTime } from "@/client/features/records/LocalDateTime";
import type { CurrencySettings } from "@/server/features/currency/services/CurrencyService";
import {
  refreshRates,
  removeManualRate,
  setManualRate,
} from "@/serverFunctions/currency";
import { CURRENCIES } from "@/shared/currency";
import { manualRateFormSchema } from "@/types/schemas/currency";

const formatRate = (rate: number) =>
  rate.toLocaleString("en-US", { maximumFractionDigits: 10 });

type Rate = CurrencySettings["rates"][number];

const COLUMNS: GridColumn<Rate>[] = [
  {
    id: "currency",
    header: "Currency",
    width: "minmax(160px, 1fr)",
    cell: (rate) => (
      <span>
        <span className="o-crm-strong">{rate.currency}</span>
        {rate.name ? <span className="o-ws-muted"> · {rate.name}</span> : null}
      </span>
    ),
  },
  {
    id: "rate",
    header: "Rate",
    width: "120px",
    align: "end",
    cell: (rate) => formatRate(rate.rate),
  },
  {
    id: "source",
    header: "Source",
    width: "96px",
    hideBelow: 480,
    cell: (rate) => (
      <span className="o-ws-muted">
        {rate.source === "MANUAL" ? "By hand" : "Fetched"}
      </span>
    ),
  },
  {
    id: "asOf",
    header: "As of",
    width: "120px",
    align: "end",
    hideBelow: 400,
    cell: (rate) => (
      <span className="o-ws-muted">
        <RelativeTime date={rate.asOf} />
      </span>
    ),
  },
];

/**
 * Settings → Currencies' rates: fetched daily for everyone, and the
 * organization's own, which win. Owners and admins refresh them and enter
 * or remove their own.
 */
export function ExchangeRates({
  settings,
  canManage,
}: {
  settings: CurrencySettings;
  canManage: boolean;
}) {
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Rate | null>(null);
  const queryClient = useQueryClient();
  // Rates convert deals, which moves totals well beyond this page.
  const invalidateAll = () => queryClient.invalidateQueries();

  const refresh = useMutation({
    mutationFn: () => refreshRates(),
    onSuccess: async () => {
      await invalidateAll();
      toast.success("Rates refreshed.");
    },
    onError: (error) => {
      toast.error(
        getErrorCode(error) === "UPSTREAM_UNAVAILABLE"
          ? "Couldn't update exchange rates."
          : getStandardErrorMessage(error),
      );
    },
  });

  const remove = useMutation({
    mutationFn: (currency: string) => removeManualRate({ data: { currency } }),
    onSuccess: async () => {
      await invalidateAll();
      toast.success("Rate removed.");
    },
    onSettled: () => setRemoving(null),
  });

  const base = settings.reportingCurrency;

  return (
    <SettingsSection
      title="Exchange rates"
      action={
        canManage ? (
          <>
            <Btn size="sm" onClick={() => setAdding((value) => !value)}>
              {adding ? "Cancel" : "Add rate"}
            </Btn>
            <Btn
              size="sm"
              pending={refresh.isPending}
              onClick={() => refresh.mutate()}
            >
              Refresh
            </Btn>
          </>
        ) : null
      }
    >
      <SettingsCard flush>
        {canManage && adding ? (
          <div className="o-crm-ws-pad">
            {/* Remounted per base, so it never offers the reporting currency. */}
            <ManualRateForm
              key={base}
              base={base}
              onSaved={() => setAdding(false)}
            />
          </div>
        ) : null}
        {settings.rates.length === 0 ? (
          <p className="o-crm-ws-pad o-crm-ws-quiet">
            {settings.inUse.length > 0 &&
            settings.inUse.every((row) => row.currency === base)
              ? `All deals use ${base}. No conversion is needed.`
              : "Add a rate when you use another currency."}
          </p>
        ) : (
          <DataGrid
            label="Exchange rates"
            columns={COLUMNS}
            rows={settings.rates}
            getRowId={(rate) => rate.currency}
            actionsWidth="48px"
            rowActions={
              canManage
                ? (rate) =>
                    rate.source === "MANUAL" ? (
                      <button
                        type="button"
                        className="o-btn o-btn-quiet o-sm o-icon-btn"
                        aria-label={`Remove the ${rate.currency} rate entered by hand`}
                        title="Remove rate"
                        tabIndex={-1}
                        onClick={() => setRemoving(rate)}
                      >
                        <TrashIcon aria-hidden />
                      </button>
                    ) : null
                : undefined
            }
          />
        )}
        {/* The feed's free terms ask for this link wherever its rates show. */}
        {settings.rates.some((rate) => rate.source !== "MANUAL") ? (
          <p className="o-crm-ws-credit">
            <a
              href="https://www.exchangerate-api.com"
              target="_blank"
              rel="noreferrer"
            >
              Rates By Exchange Rate API
            </a>
          </p>
        ) : null}
      </SettingsCard>
      {removing ? (
        <ConfirmAction
          title={`Remove the ${removing.currency} rate?`}
          confirmLabel="Remove"
          pending={remove.isPending}
          onConfirm={() => remove.mutate(removing.currency)}
          onClose={() => setRemoving(null)}
        >
          Deals in {removing.currency} convert at the fetched rate again, if
          there is one.
        </ConfirmAction>
      ) : null}
    </SettingsSection>
  );
}

/** A rate entered by hand: 1 unit of a currency = ? of the reporting one. */
function ManualRateForm({
  base,
  onSaved,
}: {
  base: string;
  onSaved: () => void;
}) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (input: { currency: string; rate: number }) =>
      setManualRate({ data: input }),
    onSuccess: () => queryClient.invalidateQueries(),
  });
  const currencies = CURRENCIES.filter(({ code }) => code !== base).map(
    ({ code, name }) => ({ value: code, label: `${code} · ${name}` }),
  );

  const defaultValues: { currency: string; rate: string } = {
    currency: currencies[0]?.value ?? "",
    rate: "",
  };
  const form = useAppForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: manualRateFormSchema },
    onSubmit: async ({ value, formApi }) => {
      await mutation.mutateAsync({
        currency: value.currency,
        rate: Number(value.rate),
      });
      formApi.reset();
      toast.success("Rate saved.");
      onSaved();
    },
  });

  return (
    <form.AppForm>
      <form.Form className="o-crm-rate-form">
        <div className="o-crm-rate-currency">
          <form.AppField name="currency">
            {(field) => (
              <field.SelectField label="Currency" items={currencies} />
            )}
          </form.AppField>
        </div>
        <div className="o-crm-rate-value">
          <form.Subscribe selector={(state) => state.values.currency}>
            {(currency) => (
              <form.AppField name="rate">
                {(field) => (
                  <field.TextField
                    label={`1 ${currency || "unit"} = ? ${base}`}
                    inputMode="decimal"
                    placeholder="1.09"
                    autoComplete="off"
                  />
                )}
              </form.AppField>
            )}
          </form.Subscribe>
        </div>
        <form.SubmitButton>Save</form.SubmitButton>
      </form.Form>
    </form.AppForm>
  );
}
