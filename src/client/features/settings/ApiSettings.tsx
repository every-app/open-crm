import { useQuery } from "@tanstack/react-query";
import { ArrowSquareOutIcon } from "@phosphor-icons/react";
import {
  SettingsCard,
  SettingsDisclosure,
  SettingsRow,
  SettingsSection,
} from "@/client/components/SettingsSection";
import { everyAppAccountQueryOptions } from "@/client/components/Sidebar";
import { btnClass, CopyButton } from "@/client/components/optic";
import { CodeBlock } from "@/client/features/settings/CodeBlock";
import { useCanManageWorkspace } from "@/client/features/settings/settingsQueries";

const FIRST_REQUEST =
  "List the companies in my CRM, then help me add a new contact. Ask me for any missing details.";

/**
 * Connect, authorize, and prove the connection with a real CRM tool result.
 * The CRM's rendering of everyapp.com/docs/connect-ai: the same clients and
 * the same Claude Code line, so what a person reads here and there agree.
 */
export function ApiSettings() {
  const { data: account } = useQuery(everyAppAccountQueryOptions());
  const canManage = useCanManageWorkspace();
  // The page renders in the browser (the app shell waits for the workspace),
  // where this CRM's origin is the one scripts call.
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const tokensUrl = account?.gatewayUrl
    ? `${account.gatewayUrl}/admin/tokens`
    : null;
  const mcpUrl = account?.gatewayUrl
    ? `${account.gatewayUrl}/mcp`
    : origin && `${origin}/mcp`;
  const claudeCodeCommand = mcpUrl
    ? `claude mcp add --transport http everyapp ${mcpUrl}`
    : null;

  return (
    <SettingsSection
      id="ai-clients"
      title="AI clients"
      description="Claude, ChatGPT and other AI clients can work in the CRM for you, with the access you give them."
    >
      <SettingsCard>
        <SettingsRow
          stacked
          label="Claude or ChatGPT"
          description="Add a custom connector and paste this address."
        >
          {mcpUrl ? (
            <CodeBlock value={mcpUrl} label="Copy the MCP endpoint" />
          ) : null}
        </SettingsRow>
        <SettingsRow
          stacked
          label="Claude Code"
          description="Run this in a terminal, then type /mcp, choose everyapp and Authenticate."
        >
          {claudeCodeCommand ? (
            <CodeBlock
              value={claudeCodeCommand}
              label="Copy the Claude Code command"
            />
          ) : null}
        </SettingsRow>
        <SettingsRow
          label="Sign in"
          description={
            account?.gatewayUrl
              ? "Your Every App sign-in page opens: sign in, allow the CRM, and choose whether your AI client may change things or only read."
              : "This endpoint uses bearer-token authentication. Ask an owner or admin for access."
          }
        />
        <SettingsRow
          stacked
          label="Try your first request"
          description="Paste this into your AI client to check that it works."
        >
          <div className="o-crm-quote">
            <p>{FIRST_REQUEST}</p>
            <CopyButton
              value={FIRST_REQUEST}
              label="Copy first request"
              successMessage="Copied."
              variant="quiet"
              iconOnly
            />
          </div>
        </SettingsRow>
      </SettingsCard>
      {canManage && tokensUrl ? (
        <SettingsDisclosure
          id="personal-access-tokens"
          title="Personal access tokens"
        >
          <SettingsCard>
            <SettingsRow
              label="Bearer-token clients"
              description="Cursor and other tools add the same address as an MCP server. Tools that can't sign in on their own take a personal access token instead, as the Authorization: Bearer header."
            >
              <OpenLink href={tokensUrl}>Open Tokens on Every App</OpenLink>
            </SettingsRow>
          </SettingsCard>
        </SettingsDisclosure>
      ) : null}
    </SettingsSection>
  );
}

function OpenLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={btnClass("secondary")}
    >
      {children}
      <ArrowSquareOutIcon aria-hidden />
    </a>
  );
}
