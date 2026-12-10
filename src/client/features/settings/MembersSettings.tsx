import { useQuery } from "@tanstack/react-query";
import { ArrowSquareOutIcon } from "@phosphor-icons/react";
import {
  SettingsCard,
  SettingsRow,
  SettingsSection,
} from "@/client/components/SettingsSection";
import { everyAppAccountQueryOptions } from "@/client/components/Sidebar";
import { btnClass } from "@/client/components/optic";
import { useCanManageWorkspace } from "./settingsQueries";

/** The gateway owns invitations, membership and roles. */
export function MembersSettings() {
  const { data: account } = useQuery(everyAppAccountQueryOptions());
  const canManage = useCanManageWorkspace();
  return (
    <SettingsSection id="members" title="Members">
      <SettingsCard>
        <SettingsRow
          label="Team access"
          description="Members, roles and invitations are managed on Every App."
        >
          {canManage && account?.gatewayUrl ? (
            <a
              href={`${account.gatewayUrl}/admin/users`}
              target="_blank"
              rel="noreferrer"
              className={btnClass("secondary", "sm")}
            >
              Manage members
              <ArrowSquareOutIcon aria-hidden />
            </a>
          ) : null}
        </SettingsRow>
      </SettingsCard>
    </SettingsSection>
  );
}
