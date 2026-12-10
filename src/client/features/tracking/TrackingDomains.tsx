import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { revalidateLogic } from "@tanstack/react-form";
import { GlobeIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { EmptyState } from "@/client/components/EmptyState";
import {
  Btn,
  ConfirmAction,
  DataGrid,
  GlassDialog,
  type GridColumn,
} from "@/client/components/optic";
import {
  SettingsCard,
  SettingsSection,
} from "@/client/components/SettingsSection";
import { useAppForm } from "@/client/components/form/useAppForm";
import { RelativeTime } from "@/client/features/records/LocalDateTime";
import { useTrackingMutation } from "@/client/features/tracking/trackingQueries";
import {
  getErrorCode,
  getStandardErrorMessage,
} from "@/client/lib/error-messages";
import type { TrackingSettings } from "@/server/features/tracking/services/TrackingSettingsService";
import {
  addTrackedDomain,
  removeTrackedDomain,
} from "@/serverFunctions/tracking";
import {
  DOMAIN_SCOPE_LABELS,
  DOMAIN_SCOPES,
  type DomainScope,
} from "@/shared/tracking";
import {
  addTrackedDomainSchema,
  type AddTrackedDomainInput,
} from "@/types/schemas/tracking";

type Domain = TrackingSettings["domains"][number];

const COLUMNS: GridColumn<Domain>[] = [
  {
    id: "host",
    header: "Domain",
    width: "minmax(160px, 1fr)",
    cell: (domain) => domain.host,
  },
  {
    id: "scope",
    header: "Scope",
    width: "minmax(140px, 220px)",
    hideBelow: 560,
    cell: (domain) => (
      <span className="o-ws-muted">{DOMAIN_SCOPE_LABELS[domain.scope]}</span>
    ),
  },
  {
    id: "views",
    header: "Page views",
    width: "104px",
    align: "end",
    cell: (domain) => domain.pageViews.toLocaleString("en-US"),
  },
  {
    id: "seen",
    header: "Last seen",
    width: "120px",
    align: "end",
    hideBelow: 420,
    cell: (domain) =>
      domain.lastSeenAt ? (
        <span className="o-ws-muted">
          <RelativeTime date={domain.lastSeenAt} />
        </span>
      ) : (
        <span className="o-ws-muted">—</span>
      ),
  },
];

/** The hosts the script records on. Owners and admins add and remove them. */
export function TrackingDomains({
  settings,
  canManage,
}: {
  settings: TrackingSettings;
  canManage: boolean;
}) {
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Domain | null>(null);
  const remove = useTrackingMutation(
    (id: string) => removeTrackedDomain({ data: { id } }),
    () => {
      setRemoving(null);
      toast.success("Domain removed.");
    },
  );

  return (
    <SettingsSection
      title="Allowed domains"
      action={
        <Btn
          variant="primary"
          size="sm"
          disabled={!canManage}
          icon={<PlusIcon aria-hidden />}
          onClick={() => setAdding(true)}
        >
          Add domain
        </Btn>
      }
    >
      <SettingsCard flush>
        {settings.domains.length === 0 ? (
          <EmptyState
            icon={GlobeIcon}
            compact
            title="Add a domain to get your tracking script"
          />
        ) : (
          <DataGrid
            label="Allowed domains"
            columns={COLUMNS}
            rows={settings.domains}
            getRowId={(domain) => domain.id}
            actionsWidth="48px"
            rowActions={
              canManage
                ? (domain) => (
                    <button
                      type="button"
                      className="o-btn o-btn-quiet o-sm o-icon-btn"
                      aria-label={`Remove ${domain.host}`}
                      title="Remove domain"
                      tabIndex={-1}
                      onClick={() => setRemoving(domain)}
                    >
                      <TrashIcon aria-hidden />
                    </button>
                  )
                : undefined
            }
          />
        )}
      </SettingsCard>
      {adding ? <AddDomainDialog onClose={() => setAdding(false)} /> : null}
      {removing ? (
        <ConfirmAction
          title={`Remove ${removing.host}?`}
          confirmLabel="Remove"
          pending={remove.isPending}
          onConfirm={() => remove.mutate(removing.id)}
          onClose={() => setRemoving(null)}
        />
      ) : null}
    </SettingsSection>
  );
}

const FORM_ID = "add-tracked-domain";

const SCOPE_ITEMS = DOMAIN_SCOPES.map((scope) => ({
  value: scope,
  label: DOMAIN_SCOPE_LABELS[scope],
}));

function AddDomainDialog({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const add = useMutation({
    mutationFn: (input: AddTrackedDomainInput) =>
      addTrackedDomain({ data: input }),
    // The form shows a taken or unreadable domain on the field itself.
    meta: { errorToast: false },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["tracking"] });
      toast.success("Domain added.");
      onClose();
    },
  });
  const defaultValues: { host: string; scope: DomainScope } = {
    host: "",
    scope: "SITE_AND_SUBDOMAINS",
  };
  const form = useAppForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: addTrackedDomainSchema },
    onSubmit: async ({ value, formApi }) => {
      try {
        await add.mutateAsync(value);
      } catch (error) {
        const code = getErrorCode(error);
        if (code === "CONFLICT" || code === "VALIDATION_ERROR") {
          formApi.setErrorMap({
            onSubmit: {
              fields: {
                host:
                  code === "CONFLICT"
                    ? "That domain is already on the list."
                    : "Enter a domain, like acme.com.",
              },
            },
          });
        } else {
          toast.error(getStandardErrorMessage(error));
        }
      }
    },
  });

  return (
    <form.AppForm>
      <GlassDialog
        title="Add domain"
        onClose={onClose}
        actions={
          <>
            <Btn variant="quiet" onClick={onClose}>
              Cancel
            </Btn>
            <form.SubmitButton form={FORM_ID}>Add</form.SubmitButton>
          </>
        }
      >
        <form.Form id={FORM_ID}>
          <form.AppField name="host">
            {(field) => (
              <field.TextField
                label="Domain"
                placeholder="acme.com"
                autoFocus
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
              />
            )}
          </form.AppField>
          <form.AppField name="scope">
            {(field) => <field.SelectField label="Scope" items={SCOPE_ITEMS} />}
          </form.AppField>
        </form.Form>
      </GlassDialog>
    </form.AppForm>
  );
}
