import { Link, rootRouteId, useMatch, useRouter } from "@tanstack/react-router";
import type { ErrorComponentProps } from "@tanstack/react-router";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { Btn, btnClass } from "@/client/components/optic";
import { StatusCard } from "@/client/components/StatusCard";

export function DefaultCatchBoundary({ error }: ErrorComponentProps) {
  const router = useRouter();
  const isRoot = useMatch({
    strict: false,
    select: (state) => state.id === rootRouteId,
  });

  const message = getStandardErrorMessage(error, "Something went wrong.");
  return (
    <div className="flex min-w-0 flex-1 items-center justify-center p-4">
      <StatusCard
        centered
        actions={
          <>
            <Btn
              size="sm"
              variant="primary"
              onClick={() => {
                void router.invalidate();
              }}
            >
              Try again
            </Btn>
            {isRoot ? (
              <Link to="/" className={btnClass("secondary", "sm")}>
                Contacts
              </Link>
            ) : (
              <Link
                to="/"
                className={btnClass("secondary", "sm")}
                onClick={(e) => {
                  e.preventDefault();
                  window.history.back();
                }}
              >
                Go back
              </Link>
            )}
          </>
        }
      >
        <p className="o-status-error">{message}</p>
      </StatusCard>
    </div>
  );
}
