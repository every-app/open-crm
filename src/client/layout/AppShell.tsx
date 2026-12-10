import type * as React from "react";
import { Link } from "@tanstack/react-router";
import { SidebarSimpleIcon } from "@phosphor-icons/react";
import { cn } from "cn";
import { btnClass } from "@/client/components/optic";
import { Sidebar } from "@/client/components/Sidebar";
import {
  SidebarInset,
  SidebarProvider,
  useSidebar,
} from "@/client/components/ui/sidebar";
import { OpticFinish } from "@/client/features/optic/OpticFinish";
import { PRODUCT_NAME } from "@/client/lib/page-title";

export function AppLayout({
  children,
  sidebarHeader,
}: {
  children: React.ReactNode;
  sidebarHeader?: React.ReactNode;
}) {
  return (
    <SidebarProvider className="h-[100dvh] min-h-0 overflow-hidden">
      <Sidebar header={sidebarHeader} />
      {/* The Optic glass finish covers the whole app: the ground and the
          tokens on <html>. */}
      <OpticFinish />
      <SidebarInset className="o-canvas min-h-0 overflow-hidden">
        <MobileTopBar />
        <div className="min-h-0 flex-1 overflow-auto">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}

function MobileTopBar() {
  const { toggleSidebar } = useSidebar();
  return (
    // The installed iOS app draws under the status bar (viewport-fit=cover with
    // a translucent status bar), so the bar pads itself below it.
    <div className="flex shrink-0 items-center gap-1 border-b border-border bg-card px-2 pt-[calc(env(safe-area-inset-top)+--spacing(1.5))] pb-1.5 md:hidden">
      <button
        type="button"
        aria-label="Toggle sidebar"
        className={cn(btnClass("quiet", "sm"), "o-icon-btn")}
        onClick={toggleSidebar}
      >
        <SidebarSimpleIcon aria-hidden />
      </button>
      <Link to="/" className="ml-1 font-semibold text-foreground">
        {PRODUCT_NAME}
      </Link>
    </div>
  );
}
