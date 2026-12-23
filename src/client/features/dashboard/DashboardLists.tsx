import { useQuery } from "@tanstack/react-query";
import { everyAppAccountQueryOptions } from "@/client/components/Sidebar";
import { DataGrid, type GridColumn } from "@/client/components/optic";
import {
  AboutRecord,
  TaskCheckbox,
} from "@/client/features/activities/TaskParts";
import {
  ACTIVITY_PRESENTATION,
  activityAuthor,
  activityHeadline,
} from "@/client/features/activities/activityFormat";
import {
  formatCount,
  formatMoneyCompact,
  type DashboardSummary,
} from "@/client/features/dashboard/dashboardFormat";
import { DashPanel, PanelLink } from "@/client/features/dashboard/parts";
import {
  RelativeDay,
  RelativeTime,
} from "@/client/features/records/LocalDateTime";
import { fullName } from "@/client/features/companies/companyFormat";
import { RecordLink } from "@/client/features/records/RecordLink";
import { EmptyValue, EntityLogo } from "@/client/features/records/cells";
import { DEAL_STAGE_LABELS } from "@/shared/deal-stages";

// The lists under Home's figures: the deals worth chasing, the viewer's
// overdue tasks, and what happened last.

/** How a deal's value compares with the largest: one hue, a lighter track. */
function ValueMeter({ share }: { share: number }) {
  return (
    <span className="o-crm-meter">
      <span
        style={{
          width: `${Math.round(Math.min(Math.max(share, 0), 1) * 100)}%`,
        }}
      />
    </span>
  );
}

export function DealsInProgress({ summary }: { summary: DashboardSummary }) {
  const account = useQuery(everyAppAccountQueryOptions());
  const deals = summary.biggestOpen;
  const largest = deals[0]?.baseAmount ?? 0;
  if (deals.length === 0) return null;
  const { pipeline, closingThisMonth, reportingCurrency } = summary;
  const money = (value: number) => formatMoneyCompact(value, reportingCurrency);
  return (
    <DashPanel
      id="open-deals"
      title="Open deals"
      wide
      // The pipeline's total lives here, over the deals that make it up
      // (SalesSummary leaves it out while this panel shows).
      meta={
        pipeline.count > 0 ? (
          <span className="o-crm-dash-meta">
            <span>
              Open pipeline{" "}
              <span className="o-dash-meta-strong">
                {money(pipeline.total)}
              </span>
            </span>
            <span>&nbsp;· {formatCount(pipeline.count, "deal")}</span>
            {closingThisMonth.count > 0 ? (
              <span>
                &nbsp;· {money(closingThisMonth.value)} due this month
              </span>
            ) : null}
          </span>
        ) : undefined
      }
      action={
        summary.scope === "me" && !account.data ? null : (
          <PanelLink
            to="/deals"
            search={{
              status: "open",
              owner:
                summary.scope === "me" && account.data
                  ? [account.data.userId]
                  : undefined,
            }}
          >
            Deals
          </PanelLink>
        )
      }
    >
      <div className="o-dash-body">
        {pipeline.weighted.value !== null ? (
          <p className="o-dash-quiet">
            Weighted pipeline{" "}
            <strong className="o-dash-meta-strong">
              {money(pipeline.weighted.value)}
            </strong>{" "}
            · Covers {pipeline.weighted.coveredCount} of{" "}
            {formatCount(pipeline.count, "deal")} (
            {money(pipeline.weighted.coveredValue)} of {money(pipeline.total)})
            · From the workspace's {pipeline.weighted.windowDays}-day win rates
            by stage
          </p>
        ) : null}
        <ul className="o-crm-dash-list">
          {deals.map((deal) => (
            <li key={deal.id} className="o-crm-dash-row">
              <EntityLogo
                src={deal.company.iconUrl}
                darkSrc={deal.company.iconDarkUrl}
                tone={deal.company.iconTone}
                name={deal.company.name}
                size="sm"
              />
              <span className="o-crm-dash-main">
                <RecordLink
                  record={{ kind: "deal", id: deal.id }}
                  className="o-crm-dash-name"
                >
                  {deal.name}
                </RecordLink>
                <span className="o-crm-dash-sub">
                  {deal.company.name} · {DEAL_STAGE_LABELS[deal.stage]}{" "}
                  <RelativeTime date={deal.stageChangedAt} />
                </span>
                {deal.followUpAt ? (
                  <span className="o-crm-dash-follow">
                    Follow-up <RelativeDay date={deal.followUpAt} />
                  </span>
                ) : null}
              </span>
              <ValueMeter
                share={largest > 0 ? (deal.baseAmount ?? 0) / largest : 0}
              />
              <span className="o-crm-dash-amount">
                {deal.amount === null ? (
                  <EmptyValue />
                ) : (
                  formatMoneyCompact(deal.amount, deal.currency)
                )}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </DashPanel>
  );
}

export function OverdueTasks({
  summary,
  dealsEnabled,
}: {
  summary: DashboardSummary;
  dealsEnabled: boolean;
}) {
  const tasks = summary.overdueTasks;
  if (tasks.length === 0) return null;
  return (
    <DashPanel id="overdue-tasks" title="Overdue tasks">
      <div className="o-dash-body">
        <ul className="o-crm-dash-list">
          {tasks.map((task) => (
            <li key={task.id} className="o-crm-dash-row o-crm-dash-top">
              <span className="o-crm-dash-check">
                <TaskCheckbox task={task} />
              </span>
              <span className="o-crm-dash-main">
                <span className="o-crm-dash-name">{task.subject}</span>
                <span className="o-crm-dash-sub">
                  <AboutRecord entry={task} dealsEnabled={dealsEnabled} />
                </span>
              </span>
              {/* Every one is overdue: the panel's title says so. */}
              {task.dueAt ? (
                <span className="o-crm-dash-overdue">
                  <RelativeDay date={task.dueAt} />
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </DashPanel>
  );
}

type RecentEntry = DashboardSummary["recentActivity"][number];

/** What happened last; its third column is the deal, or the person while deals are off. */
export function RecentActivity({
  summary,
  dealsEnabled,
}: {
  summary: DashboardSummary;
  dealsEnabled: boolean;
}) {
  const entries = summary.recentActivity;
  if (entries.length === 0) return null;
  const columns: GridColumn<RecentEntry>[] = [
    {
      id: "activity",
      header: "Activity",
      width: "minmax(200px, 1fr)",
      cell: (entry) => {
        const { label, icon: Icon } = ACTIVITY_PRESENTATION[entry.type];
        return (
          <span className="o-crm-dash-activity">
            <Icon aria-label={label} />
            <span>{activityHeadline(entry) ?? entry.body ?? label}</span>
          </span>
        );
      },
    },
    {
      id: "company",
      header: "Company",
      width: "176px",
      hideBelow: 640,
      cell: (entry) =>
        entry.company ? (
          <RecordLink record={{ kind: "company", id: entry.company.id }}>
            {entry.company.name}
          </RecordLink>
        ) : (
          <EmptyValue />
        ),
    },
    {
      id: "related",
      header: dealsEnabled ? "Deal" : "Contact",
      width: "192px",
      hideBelow: 860,
      cell: (entry) =>
        dealsEnabled && entry.deal ? (
          <RecordLink record={{ kind: "deal", id: entry.deal.id }}>
            {entry.deal.name}
          </RecordLink>
        ) : !dealsEnabled && entry.contact ? (
          <RecordLink record={{ kind: "contact", id: entry.contact.id }}>
            {fullName(entry.contact)}
          </RecordLink>
        ) : (
          <EmptyValue />
        ),
    },
    {
      id: "who",
      header: "Who",
      width: "128px",
      hideBelow: 640,
      cell: (entry) => (
        <span className="o-crm-dash-quiet">{activityAuthor(entry)}</span>
      ),
    },
    {
      id: "when",
      header: "When",
      width: "136px",
      align: "end",
      cell: (entry) => (
        <span className="o-crm-dash-quiet">
          <RelativeTime date={entry.createdAt} />
        </span>
      ),
    },
  ];
  return (
    <DashPanel id="recent-activity" title="Recent activity" wide>
      <DataGrid
        label="Recent activity"
        columns={columns}
        rows={entries}
        getRowId={(entry) => entry.id}
      />
    </DashPanel>
  );
}
