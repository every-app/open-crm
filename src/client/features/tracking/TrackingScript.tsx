import { useState } from "react";
import { toast } from "sonner";
import { ConfirmAction, Seg } from "@/client/components/optic";
import {
  SettingsCard,
  SettingsRow,
  SettingsSection,
} from "@/client/components/SettingsSection";
import { CodeBlock } from "@/client/features/settings/CodeBlock";
import { TitleWithStatus } from "@/client/features/settings/ConnectionStatus";
import { DangerRow, DangerZone } from "@/client/features/settings/DangerZone";
import { SwitchRow } from "@/client/features/tracking/TrackingOptions";
import { useTrackingMutation } from "@/client/features/tracking/trackingQueries";
import type { TrackingSettings } from "@/server/features/tracking/services/TrackingSettingsService";
import {
  rotateTrackingSiteId,
  setTrackingFlag,
} from "@/serverFunctions/tracking";

function Status({ settings }: { settings: TrackingSettings }) {
  if (settings.paused) {
    return (
      <span className="o-ws-status" data-tone="warn">
        Paused
      </span>
    );
  }
  if (settings.receivingSince) {
    return (
      <span className="o-ws-status" data-tone="ok">
        Receiving page views
      </span>
    );
  }
  return <span className="o-ws-status">No page views yet</span>;
}

type Method = "html" | "gtm";

const METHODS: { value: Method; label: string }[] = [
  { value: "html", label: "Paste into your HTML" },
  { value: "gtm", label: "Google Tag Manager" },
];

/**
 * The tag, one way to install it at a time as the original CRM folds them
 * (pasted into the HTML, or added through Tag Manager), and pausing it.
 * Every member can copy it; owners and admins pause it.
 */
export function TrackingScript({
  settings,
  canManage,
}: {
  settings: TrackingSettings;
  canManage: boolean;
}) {
  const pause = useTrackingMutation(
    (paused: boolean) =>
      setTrackingFlag({ data: { flag: "paused", enabled: paused } }),
    (paused) =>
      toast.success(
        paused
          ? "Tracking paused. The script stops recording within five minutes."
          : "Tracking resumed.",
      ),
  );

  const [method, setMethod] = useState<Method>("html");
  const snippet =
    method === "html" ? settings.snippet : settings.tagManagerSnippet;

  return (
    <SettingsSection
      title={
        <TitleWithStatus status={<Status settings={settings} />}>
          Tracking script
        </TitleWithStatus>
      }
    >
      <SettingsCard>
        <SettingsRow stacked label="Install it">
          <div className="o-ws-fit">
            <Seg
              size="sm"
              label="How to install the script"
              value={method}
              onChange={setMethod}
              options={METHODS}
            />
          </div>
          {snippet ? (
            <CodeBlock value={snippet} successMessage="Copied." />
          ) : null}
          {method === "gtm" ? (
            <ol className="o-crm-steps">
              <li>In Tag Manager, add a new Custom HTML tag.</li>
              <li>
                Paste this snippet — not the HTML one — as the tag&apos;s HTML.
              </li>
              <li>Trigger it on All Pages, then publish the container.</li>
            </ol>
          ) : null}
        </SettingsRow>
        <SwitchRow
          label="Pause tracking"
          hint="The script keeps loading and records nothing."
          checked={settings.paused}
          disabled={!canManage || pause.isPending}
          onChange={(paused) => pause.mutate(paused)}
        />
      </SettingsCard>
    </SettingsSection>
  );
}

/** The kill switch for a snippet that must stop everywhere at once. */
export function RotateSiteId() {
  const [rotating, setRotating] = useState(false);
  const rotate = useTrackingMutation(
    () => rotateTrackingSiteId(),
    () => {
      setRotating(false);
      toast.success("Site ID rotated. Paste the new tag on your website.");
    },
  );

  return (
    <DangerZone>
      <DangerRow
        label="Rotate site ID"
        description="Every copy of the old script stops recording at once."
        action="Rotate"
        pending={rotate.isPending}
        onClick={() => setRotating(true)}
      />
      {rotating ? (
        <ConfirmAction
          title="Rotate the site ID?"
          confirmLabel="Rotate"
          pending={rotate.isPending}
          onClose={() => setRotating(false)}
          onConfirm={() => rotate.mutate(undefined)}
        >
          Every copy of the old script stops recording at once.
        </ConfirmAction>
      ) : null}
    </DangerZone>
  );
}
