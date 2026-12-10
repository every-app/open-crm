import { Link } from "@tanstack/react-router";
import { btnClass } from "@/client/components/optic";
import { StatusCard } from "@/client/components/StatusCard";

/** An address with no page behind it. */
export function NotFound() {
  return (
    <div className="flex min-h-full items-center justify-center p-4">
      <StatusCard
        title="Page not found"
        actions={
          <Link to="/contacts" className={btnClass("primary")}>
            Go to Contacts
          </Link>
        }
      >
        There is nothing at this address.
      </StatusCard>
    </div>
  );
}
