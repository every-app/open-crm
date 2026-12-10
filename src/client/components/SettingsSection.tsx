import { createContext, useContext, useId, type ReactNode } from "react";
import { useLocation } from "@tanstack/react-router";
import { CaretDownIcon } from "@phosphor-icons/react";
import { cn } from "cn";
import { Panel } from "@/client/components/optic";

// Settings pages are OpenSEO's workspace sections: a glass panel per
// section, with its title, a line under it and its actions in the head, then
// rows: what the setting is on the left, its control on the right. The
// layout is in src/client/features/settings/layout.tsx.

const InSection = createContext(false);

/** A titled section of settings: a panel of `SettingsCard`s. */
export function SettingsSection({
  id,
  title,
  description,
  action,
  children,
}: {
  id?: string;
  title: ReactNode;
  description?: ReactNode;
  /** A control beside the title, such as a "New" button for a table. */
  action?: ReactNode;
  children: ReactNode;
}) {
  const titleId = useId();
  return (
    <section id={id} className="o-ws-sec-wrap">
      <Panel as="div" className="o-ws-sec" labelledBy={titleId}>
        <header className="o-ws-sec-head">
          <div className="o-ws-sec-title">
            <h2 className="o-panel-title" id={titleId}>
              {title}
            </h2>
            {description ? <p>{description}</p> : null}
          </div>
          {action ? <div className="o-ws-sec-actions">{action}</div> : null}
        </header>
        <InSection.Provider value>
          <div className="o-crm-ws-main">{children}</div>
        </InSection.Provider>
      </Panel>
    </section>
  );
}

/**
 * A run of settings rows, divided by hairlines. Inside a section it is part
 * of the section's panel; on its own it is a panel of its own. `flush`: a
 * table or a list that runs to the panel's edges.
 */
export function SettingsCard({
  flush = false,
  children,
}: {
  flush?: boolean;
  children: ReactNode;
}) {
  const body = (
    <div className={cn("o-ws-sec-body", flush && "o-ws-flush")}>{children}</div>
  );
  if (useContext(InSection)) return body;
  return (
    <Panel as="div" className="o-ws-sec">
      {body}
    </Panel>
  );
}

/**
 * One setting: its name and what it does on the left, its control on the
 * right; in a narrow panel the control drops under the text. Pass `htmlFor`
 * when the control is a single field, so the name labels it; `field` gives a
 * text field OpenSEO's fixed column.
 */
export function SettingsRow({
  label,
  description,
  htmlFor,
  children,
  field = false,
  stacked = false,
}: {
  label: ReactNode;
  description?: ReactNode;
  htmlFor?: string;
  /** The control: a field, a select, a switch, a button or a status. */
  children?: ReactNode;
  field?: boolean;
  /** Put the control under the text at every width, for wide controls. */
  stacked?: boolean;
}) {
  const Label = htmlFor ? "label" : "div";
  return (
    <div
      className={cn(
        "o-ws-row",
        field && "o-ws-row-field",
        stacked && "o-crm-ws-row-stacked",
      )}
    >
      <div className="o-ws-row-text">
        <Label className="o-ws-row-label" htmlFor={htmlFor}>
          {label}
        </Label>
        {description ? (
          <div className="o-ws-row-desc">{description}</div>
        ) : null}
      </div>
      {children ? (
        <div className={cn("o-ws-row-ctl", !field && "o-crm-ws-ctl")}>
          {children}
        </div>
      ) : null}
    </div>
  );
}

/** The bar under a section's rows for its Save button and the like. */
export function SettingsCardFooter({ children }: { children: ReactNode }) {
  return <footer className="o-ws-sec-foot">{children}</footer>;
}

/**
 * Settings most people never need, folded away: on the page a bar the
 * sections open under, inside a section a row its rows open under. Opens by
 * itself when the address's hash is its `id`.
 */
export function SettingsDisclosure({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  const hash = useLocation({ select: (location) => location.hash });
  const inSection = useContext(InSection);
  return (
    <details
      id={id}
      open={hash === id || undefined}
      className={cn("o-crm-more", inSection && "o-crm-more-in")}
    >
      <summary
        className={cn("o-crm-more-sum", !inSection && "o-panel o-thick o-cast")}
      >
        <span className={inSection ? "o-ws-row-label" : "o-panel-title"}>
          {title}
        </span>
        <CaretDownIcon aria-hidden className="o-crm-more-caret" />
      </summary>
      <div className="o-crm-more-body">{children}</div>
    </details>
  );
}
