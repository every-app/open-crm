import { ArrowClockwiseIcon, WarningIcon } from "@phosphor-icons/react";
import { Spinner } from "@/client/components/optic";
import { EmptyState } from "@/client/components/EmptyState";

/**
 * A failure message with an optional retry, in Optic's shapes.
 *
 * - `inline` and `card`: a red strip, above content that stays on screen or
 *   inside a card or table; with a `title`, the message below.
 * - `page`: the message in place of the region that failed to load.
 */
export function ErrorState({
  title,
  message,
  onRetry,
  isRetrying = false,
  variant = "card",
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  /** Shows the retry button as pending, for example while `isFetching`. */
  isRetrying?: boolean;
  variant?: "inline" | "card" | "page";
}) {
  const button = onRetry ? (
    <button
      type="button"
      className="o-btn o-btn-secondary o-sm"
      // Busy, not disabled: the spinner stays at full strength.
      aria-busy={isRetrying || undefined}
      onClick={() => {
        if (!isRetrying) onRetry();
      }}
    >
      {isRetrying ? <Spinner size="xs" /> : <ArrowClockwiseIcon aria-hidden />}
      Try again
    </button>
  ) : null;

  if (variant === "page" || title) {
    return (
      <EmptyState
        kind="error"
        compact={variant !== "page"}
        title={title ?? "Something went wrong"}
        description={message}
        action={button}
      />
    );
  }

  return (
    <div className="o-error-strip" role="alert">
      <WarningIcon aria-hidden />
      <span>{message}</span>
      {button}
    </div>
  );
}
