import {
  SettingsCard,
  SettingsRow,
  SettingsSection,
} from "@/client/components/SettingsSection";
import {
  COPY,
  notSetUpCopy,
  type ProviderStatus,
} from "@/client/features/mailbox/connectionCopy";
import { CodeBlock } from "@/client/features/settings/CodeBlock";
import { Note } from "@/client/features/settings/layout";

/**
 * While the gateway doesn't offer the provider there is nothing to connect
 * or reconnect: what is missing and who sets it, in the gateway's words, and
 * for owners and admins the command that does. A `warning` when a connected
 * mailbox waits on it.
 */
export function ProviderSetup({
  status,
  variant,
}: {
  status: ProviderStatus;
  variant?: "warning";
}) {
  const { name } = COPY[status.provider];
  return (
    <>
      <Note tone={variant === "warning" ? "warn" : "info"}>
        {status.setup ?? notSetUpCopy(name, status.settings)}
      </Note>
      {status.command ? (
        <SettingsSection title="Set it up">
          <SettingsCard>
            <SettingsRow stacked label="Command">
              <CodeBlock value={status.command} successMessage="Copied." />
            </SettingsRow>
          </SettingsCard>
        </SettingsSection>
      ) : null}
    </>
  );
}
