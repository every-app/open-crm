import { Link, useLocation } from "@tanstack/react-router";
import type { LinkOptions } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import type { ComponentType } from "react";
import { CaretLeftIcon } from "@phosphor-icons/react";
import { cn } from "cn";
import { Wordmark } from "@/client/components/Wordmark";
import { SidebarLists } from "@/client/features/lists/SidebarLists";
import { workspaceQueryOptions } from "@/client/features/workspace/workspaceQueries";
import {
  navButtonClass,
  navItems,
  settingsNavItem,
} from "@/client/navigation/items";
import { getEveryAppAccount } from "@/serverFunctions/everyApp";
import {
  Sidebar as UiSidebar,
  SidebarContent,
  SidebarFooter as UiSidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/client/components/ui/sidebar";

export const everyAppAccountQueryOptions = () => ({
  queryKey: ["every-app-account"],
  queryFn: () => getEveryAppAccount(),
  staleTime: 5 * 60 * 1000,
});

function SidebarNavLink({
  icon: Icon,
  label,
  linkProps,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  linkProps: LinkOptions;
}) {
  const { setOpenMobile } = useSidebar();
  // A list opens in the contacts or companies page; its own row is active then.
  const listOpen = useLocation({
    select: (location) => "list" in location.search,
  });
  return (
    <SidebarMenuItem>
      <Link
        {...linkProps}
        activeOptions={{
          exact: false,
          includeSearch: false,
          ...linkProps.activeOptions,
        }}
        onClick={() => setOpenMobile(false)}
      >
        {({ isActive }) => (
          <SidebarMenuButton
            render={<span />}
            isActive={isActive && !listOpen}
            className={navButtonClass}
          >
            <Icon className="size-4" />
            <span>{label}</span>
          </SidebarMenuButton>
        )}
      </Link>
    </SidebarMenuItem>
  );
}

export function Sidebar({
  header,
}: {
  /** Rendered under the product name: the quick search. */
  header?: React.ReactNode;
}) {
  const { setOpenMobile } = useSidebar();
  const dealsEnabled =
    useQuery(workspaceQueryOptions()).data?.dealsEnabled ?? false;

  return (
    <UiSidebar variant="inset" collapsible="offcanvas" className="md:!p-0">
      <SidebarHeader className="gap-0 px-3 pt-2 pb-1">
        <EveryAppLink />
        <Link
          to="/"
          onClick={() => setOpenMobile(false)}
          className="o-brand o-brand-sm px-1 pt-0.5 pb-3"
        >
          <Wordmark />
        </Link>
        {header}
      </SidebarHeader>

      <SidebarContent>
        <nav aria-label="Main navigation">
          <SidebarGroup className="py-1">
            <SidebarGroupContent>
              <SidebarMenu>
                {navItems
                  .filter((item) => !item.dealsOnly || dealsEnabled)
                  .map((item) => (
                    <SidebarNavLink
                      key={item.label}
                      icon={item.icon}
                      label={item.label}
                      linkProps={item.link}
                    />
                  ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          <SidebarLists onNavigate={() => setOpenMobile(false)} />
        </nav>
      </SidebarContent>
      <UiSidebarFooter className="gap-0 border-t border-sidebar-border pb-safe">
        <SidebarMenu>
          <SidebarNavLink
            icon={settingsNavItem.icon}
            label={settingsNavItem.label}
            linkProps={settingsNavItem.link}
          />
        </SidebarMenu>
      </UiSidebarFooter>
    </UiSidebar>
  );
}

/**
 * The way back up, first in the sidebar as in every Every App app: the
 * gateway owns sign-in, organizations, teams and the other apps. The row
 * keeps its height while the gateway's URL loads so the header doesn't jump.
 */
function EveryAppLink() {
  const accountQuery = useQuery(everyAppAccountQueryOptions());
  const gatewayUrl = accountQuery.data?.gatewayUrl;
  if (!accountQuery.isPending && !gatewayUrl) return null;
  return (
    <a
      href={gatewayUrl ?? undefined}
      aria-label="Back to Every App"
      className={cn(
        "mb-1 inline-flex h-7 w-fit items-center gap-0.5 rounded-md pr-2 pl-0.5 text-sm text-sidebar-foreground/60 transition-colors hover:text-sidebar-foreground",
        accountQuery.isPending && "invisible",
      )}
    >
      <CaretLeftIcon className="size-4" aria-hidden />
      <span>Every App</span>
    </a>
  );
}
