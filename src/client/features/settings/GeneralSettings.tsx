import { useQuery } from "@tanstack/react-query";
import { MonitorIcon, MoonIcon, SunIcon } from "@phosphor-icons/react";
import { Seg } from "@/client/components/optic";
import { ExportAllRow } from "@/client/features/csv/ExportAllSection";
import {
  SettingsCard,
  SettingsDisclosure,
  SettingsRow,
  SettingsSection,
} from "@/client/components/SettingsSection";
import { ArchiveRetentionRow } from "@/client/features/settings/ArchiveRetentionRow";
import { Note } from "@/client/features/settings/layout";
import { MembersSettings } from "./MembersSettings";
import { CurrencySettings } from "./CurrencySettings";
import { DealsSetting } from "./DealsSetting";
import { useCanManageWorkspace } from "@/client/features/settings/settingsQueries";
import { WorkspaceSettingsCard } from "@/client/features/workspace/WorkspaceForm";
import { workspaceQueryOptions } from "@/client/features/workspace/workspaceQueries";
import { type ThemePreference, useThemePreference } from "@/client/lib/theme";
import { hasOrgPermission } from "@/shared/org-permissions";

/**
 * Settings → Workspace: the workspace itself, who is in it, and its data.
 * Currencies only matter to deals, so they show while deals are on.
 */
export function GeneralSettings() {
  const { data: workspace } = useQuery(workspaceQueryOptions());
  const canManage = useCanManageWorkspace();
  // The app shell renders its pages once the workspace has loaded.
  if (!workspace) return null;

  return (
    <>
      {canManage ? null : (
        <Note>Only an owner or an admin can change workspace settings.</Note>
      )}
      <SettingsSection title="Workspace">
        <WorkspaceSettingsCard workspace={workspace} canManage={canManage}>
          <DealsSetting
            enabled={workspace.dealsEnabled}
            canManage={canManage}
          />
        </WorkspaceSettingsCard>
      </SettingsSection>

      <SettingsSection title="Appearance">
        <SettingsCard>
          <SettingsRow label="Theme" description="For this browser.">
            <ThemeSeg />
          </SettingsRow>
        </SettingsCard>
      </SettingsSection>

      <MembersSettings />
      {workspace.dealsEnabled ? (
        <SettingsDisclosure id="currencies" title="Currencies">
          <CurrencySettings />
        </SettingsDisclosure>
      ) : null}

      <SettingsSection title="Data">
        <SettingsCard>
          <ArchiveRetentionRow />
          {hasOrgPermission(workspace.role, { workspace: ["export"] }) ? (
            <ExportAllRow />
          ) : null}
        </SettingsCard>
      </SettingsSection>
    </>
  );
}

const THEME_OPTIONS: {
  value: ThemePreference;
  label: string;
  Icon: typeof SunIcon;
}[] = [
  { value: "system", label: "System", Icon: MonitorIcon },
  { value: "light", label: "Light", Icon: SunIcon },
  { value: "dark", label: "Dark", Icon: MoonIcon },
];

/** System / Light / Dark, as OpenSEO's Appearance setting. */
function ThemeSeg() {
  const { themePreference, setThemePreference } = useThemePreference();
  return (
    <Seg
      label="Theme"
      value={themePreference}
      onChange={setThemePreference}
      options={THEME_OPTIONS.map(({ value, label, Icon }) => ({
        value,
        label: (
          <span className="o-ws-seg-opt">
            <Icon aria-hidden />
            {label}
          </span>
        ),
      }))}
    />
  );
}
