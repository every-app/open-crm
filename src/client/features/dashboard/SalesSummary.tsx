import { Link } from "@tanstack/react-router";
import {
  StageBreakdown,
  TrendChart,
} from "@/client/features/dashboard/SalesCharts";
import {
  formatCount,
  formatMoneyCompact,
  formatPercent,
  type DashboardSummary,
} from "@/client/features/dashboard/dashboardFormat";
import { DashPanel, Stat } from "@/client/features/dashboard/parts";

// The Overview's sales, while deals are on: the headline figures, then the
// trend and the open pipeline by stage (SalesCharts), each a panel in the
// Overview's grid.

export function SalesSummary({ summary }: { summary: DashboardSummary }) {
  const {
    pipeline,
    wonThisMonth,
    wonLastMonth,
    performance,
    closingThisMonth,
    reportingCurrency: currency,
    unconverted,
  } = summary;
  const money = (value: number) => formatMoneyCompact(value, currency);
  // Comparisons need more than one populated period or stage.
  const hasTrend =
    summary.trend.filter((point) => point.won > 0 || point.created > 0).length >
    1;
  // Only the stages holding value, as the original CRM lists them.
  const openStages = pipeline.stages.filter((stage) => stage.value > 0);
  const hasStages = openStages.length > 1;
  const hasWins = wonThisMonth.count > 0 || wonLastMonth.count > 0;
  // The Open deals panel carries the pipeline in its head whenever it shows.
  const hasPipeline = pipeline.count > 0 && summary.biggestOpen.length === 0;
  const hasStats =
    hasPipeline ||
    hasWins ||
    performance.winRate !== null ||
    unconverted.count > 0;

  return (
    <>
      {hasStats ? (
        <DashPanel id="sales" title="Sales" wide>
          <div className="o-dash-body">
            {hasPipeline || hasWins || performance.winRate !== null ? (
              <dl className="o-dash-stats">
                {hasWins ? (
                  <Stat
                    label="Closed won this month"
                    value={money(wonThisMonth.value)}
                    note={`${formatCount(wonThisMonth.count, "deal")}${wonLastMonth.count > 0 ? ` · ${money(wonLastMonth.value)} last month` : ""}`}
                  />
                ) : null}
                {hasPipeline ? (
                  <Stat
                    label="Open pipeline"
                    value={money(pipeline.total)}
                    note={`${formatCount(pipeline.count, "deal")}${closingThisMonth.count > 0 ? ` · ${money(closingThisMonth.value)} due this month` : ""}`}
                  />
                ) : null}
                {performance.winRate !== null ? (
                  <Stat
                    label={`Win rate (${performance.windowDays}d)`}
                    value={formatPercent(performance.winRate)}
                    note={`${performance.wins} won · ${performance.losses} lost`}
                  />
                ) : null}
                {performance.averageDeal !== null ? (
                  <Stat
                    label={`Average deal (${performance.windowDays}d)`}
                    value={money(performance.averageDeal)}
                    note={
                      performance.averageCycleDays === null
                        ? undefined
                        : `${performance.averageCycleDays}-day cycle`
                    }
                  />
                ) : null}
              </dl>
            ) : null}
            {unconverted.count > 0 ? (
              <p className="o-dash-quiet">
                {formatCount(unconverted.count, "deal")} in{" "}
                {unconverted.currencies.join(", ")}{" "}
                {unconverted.count === 1 ? "is" : "are"} left out: no exchange
                rate.{" "}
                <Link
                  to="/settings"
                  hash="currencies"
                  className="o-dash-inline-link"
                >
                  Set one
                </Link>
                .
              </p>
            ) : null}
          </div>
        </DashPanel>
      ) : null}
      {hasTrend ? (
        <DashPanel
          id="sales-trend"
          title="Closed won vs. new pipeline"
          wide={!hasStages}
        >
          <div className="o-dash-body">
            <TrendChart trend={summary.trend} currency={currency} />
          </div>
        </DashPanel>
      ) : null}
      {hasStages ? (
        <DashPanel
          id="pipeline-stages"
          title="Open pipeline by stage"
          wide={!hasTrend}
        >
          <div className="o-dash-body">
            <StageBreakdown stages={openStages} currency={currency} />
          </div>
        </DashPanel>
      ) : null}
    </>
  );
}
