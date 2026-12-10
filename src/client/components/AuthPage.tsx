import type { ReactNode } from "react";
import { Panel } from "@/client/components/optic";
import { Wordmark } from "@/client/components/Wordmark";
import { OpticFinish } from "@/client/features/optic/OpticFinish";

// Copied from OpenSEO (every-app/private-open-seo) at
// bc69d61b17e9894445cfccedd7fc14d402431b32
// (src/client/features/auth/AuthPage.tsx); keep in step with it. The CRM has
// no sign-in of its own (the gateway signs people in), so only the frame
// came over, for onboarding.

/** The lockup above the card, the same on every page outside the app. */
function BrandLockup() {
  return (
    <div className="o-brand">
      <Wordmark />
    </div>
  );
}

export function AuthPageCard({
  title,
  helperText,
  children,
  footer,
}: {
  title: string;
  helperText?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="o-auth-stack">
      <BrandLockup />
      <Panel as="main" className="o-auth-panel">
        <div className="o-auth-card">
          <div className="o-auth-head">
            <h1 className="o-auth-title">{title}</h1>
            {helperText ? <p className="o-auth-helper">{helperText}</p> : null}
          </div>
          <div className="o-auth-body">{children}</div>
        </div>
      </Panel>
      {footer ? <div className="o-auth-after">{footer}</div> : null}
    </div>
  );
}

/**
 * The page for everything outside the app shell: the Optic finish, and a
 * column that hangs from a fixed height near the top, so the lockup stays
 * put whatever the card's height, and a tall card scrolls.
 */
export function AuthPageShell({ children }: { children: ReactNode }) {
  return (
    <div className="o-area-auth flex h-[100dvh] flex-col items-center overflow-y-auto p-4">
      <OpticFinish />
      <div className="o-auth-shell-in flex w-full flex-col items-center">
        {children}
      </div>
    </div>
  );
}
