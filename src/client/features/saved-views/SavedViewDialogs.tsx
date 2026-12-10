import { useId, useState } from "react";
import {
  Btn,
  ConfirmAction,
  GlassDialog,
  Switch,
} from "@/client/components/optic";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { revalidateLogic } from "@tanstack/react-form";
import { CheckIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { z } from "zod";
import { RowActionsMenu } from "@/client/components/RowActionsMenu";
import { useAppForm } from "@/client/components/form/useAppForm";
import { Button } from "@/client/components/ui/button";
import { Input } from "@/client/components/ui/input";
import { DropdownMenuItem } from "@/client/components/ui/dropdown-menu";
import { savedViewsQueryOptions } from "@/client/features/saved-views/savedViewQueries";
import {
  getErrorCode,
  getStandardErrorMessage,
} from "@/client/lib/error-messages";
import { isEnter } from "@/client/lib/keyboard";
import type { SavedView } from "@/server/features/saved-views/services/SavedViewService";
import {
  createSavedView,
  deleteSavedView,
  updateSavedView,
} from "@/serverFunctions/savedViews";
import type { FieldEntity } from "@/shared/crm-enums";
import {
  SAVED_VIEW_NAME_MAX,
  type SavedViewFilters,
} from "@/types/schemas/saved-views";

// The Views menu's dialogs: saving the list as a view, and renaming,
// sharing or deleting your own.

const NAME_TAKEN = "You already have a view with that name.";

const saveViewSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "A view needs a name.")
    .max(SAVED_VIEW_NAME_MAX),
  shared: z.boolean(),
});

export function SaveViewDialog({
  entity,
  filters,
  onSaved,
  onClose,
}: {
  entity: FieldEntity;
  /** The list's state; null when it is too large to save. */
  filters: SavedViewFilters | null;
  onSaved: (id: string) => void;
  onClose: () => void;
}) {
  const formId = useId();
  const queryClient = useQueryClient();
  const create = useMutation({
    mutationFn: (values: z.infer<typeof saveViewSchema>) =>
      createSavedView({
        data: {
          entity,
          name: values.name.trim(),
          shared: values.shared,
          filters: filters ?? {},
        },
      }),
    meta: { errorToast: false },
    onSuccess: async (view) => {
      await queryClient.invalidateQueries({
        queryKey: savedViewsQueryOptions(entity).queryKey,
      });
      toast.success("View saved.");
      onSaved(view.id);
      onClose();
    },
  });

  const form = useAppForm({
    defaultValues: { name: "", shared: false },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: saveViewSchema },
    onSubmit: async ({ value, formApi }) => {
      try {
        await create.mutateAsync(value);
      } catch (error) {
        if (getErrorCode(error) === "CONFLICT") {
          formApi.setErrorMap({ onSubmit: { fields: { name: NAME_TAKEN } } });
        } else {
          toast.error(getStandardErrorMessage(error));
        }
      }
    },
  });

  return (
    <form.AppForm>
      <GlassDialog
        title="Save view"
        onClose={onClose}
        actions={
          <>
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <form.SubmitButton form={formId} disabled={!filters}>
              Save
            </form.SubmitButton>
          </>
        }
      >
        <form.Form id={formId}>
          <form.AppField name="name">
            {(field) => (
              <field.TextField
                label="Name"
                maxLength={SAVED_VIEW_NAME_MAX}
                autoFocus
              />
            )}
          </form.AppField>
          <form.AppField name="shared">
            {(field) => <field.SwitchField label="Shared" />}
          </form.AppField>
          {filters ? null : (
            <p className="text-sm text-destructive">
              These filters are too large to save.
            </p>
          )}
        </form.Form>
      </GlassDialog>
    </form.AppForm>
  );
}

export function ManageViewsDialog({
  entity,
  views,
  onClose,
}: {
  entity: FieldEntity;
  views: SavedView[];
  onClose: () => void;
}) {
  return (
    <GlassDialog
      title="My views"
      onClose={onClose}
      actions={
        <Btn variant="secondary" onClick={onClose}>
          Done
        </Btn>
      }
    >
      {views.length === 0 ? (
        <p className="o-dialog-body">You have no saved views.</p>
      ) : (
        <ul className="o-crm-views">
          {views.map((view) => (
            <ManageViewRow key={view.id} entity={entity} view={view} />
          ))}
        </ul>
      )}
    </GlassDialog>
  );
}

function ManageViewRow({
  entity,
  view,
}: {
  entity: FieldEntity;
  view: SavedView;
}) {
  const queryClient = useQueryClient();
  const sharedId = useId();
  const [name, setName] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const settle = () =>
    queryClient.invalidateQueries({
      queryKey: savedViewsQueryOptions(entity).queryKey,
    });
  const update = useMutation({
    mutationFn: (patch: { name?: string; shared?: boolean }) =>
      updateSavedView({ data: { id: view.id, ...patch } }),
    onSuccess: settle,
    onError: (error) =>
      toast.error(
        getErrorCode(error) === "CONFLICT"
          ? NAME_TAKEN
          : getStandardErrorMessage(error),
      ),
  });
  const remove = useMutation({
    mutationFn: () => deleteSavedView({ data: { id: view.id } }),
    onSuccess: settle,
    onSettled: () => setDeleting(false),
  });

  const rename = () => {
    const next = name?.trim();
    setName(null);
    if (next && next !== view.name) update.mutate({ name: next });
  };

  return (
    <li className="o-crm-view-row">
      {name === null ? (
        <span className="o-crm-view-name">{view.name}</span>
      ) : (
        <>
          <Input
            aria-label={`New name for ${view.name}`}
            className="o-crm-view-input"
            autoFocus
            maxLength={SAVED_VIEW_NAME_MAX}
            value={name}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (isEnter(event)) rename();
              if (event.key === "Escape") setName(null);
            }}
          />
          <Btn
            variant="quiet"
            size="sm"
            className="o-icon-btn"
            aria-label={`Save the name of ${view.name}`}
            icon={<CheckIcon aria-hidden />}
            onClick={rename}
          />
        </>
      )}
      <label className="o-crm-view-shared" htmlFor={sharedId}>
        Shared
      </label>
      <Switch
        id={sharedId}
        checked={view.shared}
        disabled={update.isPending}
        onCheckedChange={(shared) => update.mutate({ shared })}
      />
      <RowActionsMenu label={`Actions for ${view.name}`}>
        <DropdownMenuItem
          disabled={update.isPending}
          onClick={() => setName(view.name)}
        >
          Rename
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          onClick={() => setDeleting(true)}
        >
          Delete
        </DropdownMenuItem>
      </RowActionsMenu>
      {deleting ? (
        <ConfirmAction
          title={`Delete ${view.name}?`}
          confirmLabel="Delete"
          pending={remove.isPending}
          onConfirm={() => remove.mutate()}
          onClose={() => setDeleting(false)}
        >
          {view.shared
            ? "It goes for everyone it's shared with. No records change."
            : "No records change."}
        </ConfirmAction>
      ) : null}
    </li>
  );
}
