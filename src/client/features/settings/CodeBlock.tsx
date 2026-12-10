import { CopyButton } from "@/client/components/optic";

/**
 * Text to paste somewhere else (a tag, a command) in OpenSEO's command well,
 * with its Copy button. It wraps rather than scrolls: the whole of it shows.
 */
export function CodeBlock({
  value,
  label = "Copy",
  successMessage = "Copied.",
}: {
  value: string;
  /** The Copy button's accessible name. */
  label?: string;
  successMessage?: string;
}) {
  return (
    <div className="o-ws-cmd o-crm-cmd">
      <pre>
        <code>{value}</code>
      </pre>
      <CopyButton
        value={value}
        successMessage={successMessage}
        label={label}
        variant="quiet"
        iconOnly
      />
    </div>
  );
}
