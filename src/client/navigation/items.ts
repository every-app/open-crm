import {
  BuildingsIcon,
  CurrencyCircleDollarIcon,
  GearSixIcon,
  SquaresFourIcon,
  UsersIcon,
  type Icon,
} from "@phosphor-icons/react";
import { linkOptions, type LinkOptions } from "@tanstack/react-router";

type NavItem = {
  label: string;
  icon: Icon;
  link: LinkOptions;
  /** Only while deals are on (Settings → General). */
  dealsOnly?: boolean;
};

/** A sidebar row; Optic draws the current one as a glass lozenge. */
export const navButtonClass =
  "relative text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground data-active:bg-sidebar-accent data-active:text-sidebar-accent-foreground data-active:before:absolute data-active:before:inset-y-1 data-active:before:left-0 data-active:before:w-[3px] data-active:before:rounded-r-full data-active:before:bg-primary";

/**
 * The primary navigation. Contacts come first: opening the CRM lands there.
 * The lists follow in their own section (SidebarLists).
 */
export const navItems: NavItem[] = [
  {
    label: "Contacts",
    icon: UsersIcon,
    link: linkOptions({ to: "/contacts" }),
  },
  {
    label: "Companies",
    icon: BuildingsIcon,
    link: linkOptions({ to: "/companies" }),
  },
  {
    label: "Overview",
    icon: SquaresFourIcon,
    link: linkOptions({
      to: "/overview",
      activeOptions: { includeSearch: false },
    }),
  },
  {
    label: "Deals",
    icon: CurrencyCircleDollarIcon,
    link: linkOptions({ to: "/deals" }),
    dealsOnly: true,
  },
];

/** Workspace utilities stay at the sidebar's foot. */
export const settingsNavItem: NavItem = {
  label: "Settings",
  icon: GearSixIcon,
  link: linkOptions({ to: "/settings" }),
};
