import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { revalidateLogic } from "@tanstack/react-form";
import {
  SettingsCard,
  SettingsCardFooter,
  SettingsSection,
} from "@/client/components/SettingsSection";
import { useAppForm } from "@/client/components/form/useAppForm";
import { TitleWithStatus } from "@/client/features/settings/ConnectionStatus";
import { Note } from "@/client/features/settings/layout";
import type { VerifyResult } from "@/server/features/tracking/services/TrackingSettingsService";
import { verifyTracking } from "@/serverFunctions/tracking";
import { verifyTrackingSchema } from "@/types/schemas/tracking";

/**
 * Loads one public page from the server and looks for the tag, then in the
 * page's Tag Manager containers when the HTML has none. Owners and admins
 * run it.
 */
export function VerifyInstallation({ canManage }: { canManage: boolean }) {
  const [result, setResult] = useState<VerifyResult | null>(null);
  const verify = useMutation({
    mutationFn: (url: string) => verifyTracking({ data: { url } }),
    onSuccess: setResult,
  });
  const form = useAppForm({
    defaultValues: { url: "" },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: verifyTrackingSchema },
    onSubmit: async ({ value }) => {
      setResult(null);
      await verify.mutateAsync(value.url).catch(() => {});
    },
  });

  return (
    <SettingsSection
      title={
        <TitleWithStatus status={result ? <Indicator result={result} /> : null}>
          Verify installation
        </TitleWithStatus>
      }
    >
      <form.AppForm>
        <form.Form>
          <SettingsCard>
            <form.AppField
              name="url"
              listeners={{ onChange: () => setResult(null) }}
            >
              {(field) => (
                <field.RowTextField
                  label="Page to check"
                  description="The page has to be public."
                  prefix="https://"
                  placeholder="acme.com/pricing"
                  inputMode="url"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  disabled={!canManage}
                />
              )}
            </form.AppField>
            <SettingsCardFooter>
              <form.Subscribe selector={(state) => state.values.url}>
                {(url) => (
                  <form.SubmitButton
                    variant="outline"
                    disabled={!canManage || url.trim() === ""}
                  >
                    Check
                  </form.SubmitButton>
                )}
              </form.Subscribe>
            </SettingsCardFooter>
          </SettingsCard>
        </form.Form>
      </form.AppForm>
      {result ? <Outcome result={result} /> : null}
    </SettingsSection>
  );
}

function Indicator({ result }: { result: VerifyResult }) {
  if (result.status === "found" && result.pageView) {
    return (
      <span className="o-ws-status" data-tone="ok">
        Verified just now
      </span>
    );
  }
  if (result.status === "found" && result.container?.carriesSiteId === false) {
    return (
      <span className="o-ws-status" data-tone="warn">
        Tag Manager needs a fix
      </span>
    );
  }
  return (
    <span className="o-ws-status" data-tone="warn">
      {result.status === "found" ? "No page view yet" : "Not detected"}
    </span>
  );
}

function Outcome({ result }: { result: VerifyResult }) {
  if (result.status === "unreachable") {
    return (
      <Note tone="bad">
        <p className="o-crm-note-title">Could not open {result.host}</p>
        <p>
          {result.detail} We only follow public pages, never a redirect to a
          private address.
        </p>
      </Note>
    );
  }
  if (result.status === "missing") {
    return (
      <Note tone="bad">
        <p className="o-crm-note-title">No script on {result.host}</p>
        <p>
          Check that it sits in the head, above anything that rewrites the page.
          {result.containers.length > 0
            ? ` It isn't in Tag Manager container ${result.containers.join(" or ")} either.`
            : ""}
        </p>
      </Note>
    );
  }
  if (result.container && !result.container.carriesSiteId) {
    return (
      <Note tone="bad">
        <p className="o-crm-note-title">Tag Manager will drop the site ID</p>
        <p>
          Container {result.container.id} carries the tag without the site ID in
          its URL, so the tracker never starts. Replace the tag&apos;s HTML with
          the Tag Manager snippet above.
          {result.pageView
            ? " Something on this site still sent a page view in the last five minutes."
            : ""}
        </p>
      </Note>
    );
  }
  return (
    <Note tone="ok">
      <p className="o-crm-note-title">
        {result.container
          ? `Script found in container ${result.container.id}`
          : `Script found on ${result.host}`}
      </p>
      <p>
        This domain is {result.allowed ? "on" : "not on"} the allow list.
        {result.pageView
          ? ""
          : " Open the page in a browser to send a page view."}
      </p>
    </Note>
  );
}
