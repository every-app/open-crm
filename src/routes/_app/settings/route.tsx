import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import {
  NavSeg,
  navLinkActive,
  WorkspacePage,
} from "@/client/features/settings/layout";

export const Route = createFileRoute("/_app/settings")({
  component: SettingsLayout,
});

/** Settings: its pages as tabs under the title, as OpenSEO's settings. */
function SettingsLayout() {
  return (
    <WorkspacePage
      title="Settings"
      nav={
        <NavSeg label="Settings sections">
          <Link
            to="/settings"
            activeOptions={{ exact: true, includeSearch: false }}
            activeProps={navLinkActive}
          >
            Workspace
          </Link>
          <Link
            to="/settings/connections"
            activeOptions={{ includeSearch: false }}
            activeProps={navLinkActive}
          >
            Connections
          </Link>
          <Link
            to="/settings/tracking"
            activeOptions={{ includeSearch: false }}
            activeProps={navLinkActive}
          >
            Tracking
          </Link>
        </NavSeg>
      }
    >
      <Outlet />
    </WorkspacePage>
  );
}
