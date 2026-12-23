import {
  and,
  asc,
  count,
  countDistinct,
  desc,
  eq,
  gte,
  inArray,
  isNull,
  lte,
  lt,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { db } from "@/db";
import { activity, company, deal, user } from "@/db/schema";
import { countedIn } from "@/server/features/currency/repositories/DealConversionRepository";
import { CLOSED_DEAL_STAGES, OPEN_DEAL_STAGES } from "@/shared/deal-stages";

// The deal figures behind Home. Money only ever adds up base amounts counted
// in the reporting currency (DealConversionRepository's countedIn); counts
// take every deal. Archived deals stay out of every figure, as they stay out
// of every list. Days compare as text: a date-only bound ("2026-10-01")
// orders before every timestamp of that day.

/** Whose deals: the organization's live ones, or one owner's of them. */
export type DealScope = { organizationId: string; ownerId: string | null };

export function dealsInScope(scope: DealScope): SQL {
  return (
    and(
      eq(deal.organizationId, scope.organizationId),
      isNull(deal.archivedAt),
      scope.ownerId ? eq(deal.ownerId, scope.ownerId) : undefined,
    ) ?? sql`false`
  );
}

/** Open deals by stage: how many, and what those counted in `base` add up to. */
async function openByStage(scope: DealScope, base: string) {
  return db
    .select({
      stage: deal.stage,
      deals: count(),
      valuedDeals:
        sql<number>`count(case when ${countedIn(base)} then 1 end)`.mapWith(
          Number,
        ),
      value:
        sql<number>`coalesce(sum(case when ${countedIn(base)} then ${deal.baseAmount} end), 0)`.mapWith(
          Number,
        ),
    })
    .from(deal)
    .where(and(dealsInScope(scope), inArray(deal.stage, OPEN_DEAL_STAGES)))
    .groupBy(deal.stage);
}

/** Recent closed deals that reached each open stage, counted once per stage. */
async function stageOutcomes(
  organizationId: string,
  since: string,
  through: string,
) {
  const stage = sql<string>`stage_move.value`;
  return db
    .select({
      stage,
      closed: countDistinct(deal.id),
      won: sql<number>`count(distinct case when ${deal.stage} = 'CLOSED_WON' then ${deal.id} end)`.mapWith(
        Number,
      ),
    })
    .from(deal)
    .innerJoin(
      activity,
      and(
        eq(activity.organizationId, deal.organizationId),
        eq(activity.dealId, deal.id),
        eq(activity.type, "STAGE_CHANGE"),
        gte(activity.occurredAt, deal.createdAt),
        lte(activity.occurredAt, deal.closedAt),
      ),
    )
    .innerJoin(
      // A move out of the initial stage is evidence the deal reached it, too.
      sql`json_each(case when json_valid(${activity.meta}) then ${activity.meta} end) as stage_move`,
      sql`stage_move.key in ('from', 'to')`,
    )
    .where(
      and(
        dealsInScope({ organizationId, ownerId: null }),
        inArray(deal.stage, CLOSED_DEAL_STAGES),
        gte(deal.closedAt, since),
        lte(deal.closedAt, through),
        inArray(stage, OPEN_DEAL_STAGES),
      ),
    )
    .groupBy(stage);
}

/** Deals created or closed on or after `since`: the trend and the rates. */
async function createdOrClosedSince(scope: DealScope, since: string) {
  return db
    .select({
      stage: deal.stage,
      baseAmount: deal.baseAmount,
      baseCurrency: deal.baseCurrency,
      createdAt: deal.createdAt,
      closedAt: deal.closedAt,
    })
    .from(deal)
    .where(
      and(
        dealsInScope(scope),
        or(gte(deal.createdAt, since), gte(deal.closedAt, since)),
      ),
    );
}

/** Open deals counted in `base` expected to close on a day in [from, to). */
async function closingBetween(
  scope: DealScope,
  base: string,
  from: string,
  to: string,
) {
  const [row] = await db
    .select({
      deals: count(),
      value: sql<number>`coalesce(sum(${deal.baseAmount}), 0)`.mapWith(Number),
    })
    .from(deal)
    .where(
      and(
        dealsInScope(scope),
        inArray(deal.stage, OPEN_DEAL_STAGES),
        gte(deal.expectedCloseDate, from),
        lt(deal.expectedCloseDate, to),
        countedIn(base),
      ),
    );
  return row ?? { deals: 0, value: 0 };
}

/**
 * The biggest open deals by their value in `base`, soonest close breaking
 * ties. A deal not counted in `base` has no value here and comes last, so a
 * stale figure never takes a place.
 */
async function biggestOpen(scope: DealScope, base: string, limit: number) {
  const value = sql<
    number | null
  >`case when ${countedIn(base)} then ${deal.baseAmount} end`;
  const rows = await db
    .select({
      id: deal.id,
      name: deal.name,
      stage: deal.stage,
      amount: deal.amount,
      currency: deal.currency,
      baseAmount: value,
      expectedCloseDate: deal.expectedCloseDate,
      stageChangedAt: deal.stageChangedAt,
      followUpAt: sql<
        string | null
      >`(select min(${activity.dueAt}) from ${activity}
        where ${activity.organizationId} = ${deal.organizationId}
          and ${activity.dealId} = ${deal.id}
          and ${activity.type} = 'TASK'
          and ${activity.completedAt} is null)`,
      companyId: company.id,
      companyName: company.name,
      iconUrl: company.iconUrl,
      iconDarkUrl: company.iconDarkUrl,
      iconTone: company.iconTone,
      ownerId: user.id,
      ownerName: user.name,
      ownerEmail: user.email,
      ownerImage: user.image,
    })
    .from(deal)
    .innerJoin(
      company,
      and(
        eq(company.id, deal.companyId),
        eq(company.organizationId, deal.organizationId),
      ),
    )
    .innerJoin(user, eq(user.id, deal.ownerId))
    .where(and(dealsInScope(scope), inArray(deal.stage, OPEN_DEAL_STAGES)))
    .orderBy(
      sql`(${value} is null)`,
      desc(value),
      sql`(${deal.expectedCloseDate} is null)`,
      asc(deal.expectedCloseDate),
      asc(deal.id),
    )
    .limit(limit);
  return rows.map(
    ({
      companyId,
      companyName,
      iconUrl,
      iconDarkUrl,
      iconTone,
      ownerId,
      ownerName,
      ownerEmail,
      ownerImage,
      ...row
    }) => ({
      ...row,
      company: {
        id: companyId,
        name: companyName,
        iconUrl,
        iconDarkUrl,
        iconTone,
      },
      owner: {
        id: ownerId,
        name: ownerName,
        email: ownerEmail,
        image: ownerImage,
      },
    }),
  );
}

/** A live company to start a deal with, newest first. */
async function firstCompany(organizationId: string) {
  const [row] = await db
    .select({ id: company.id, name: company.name })
    .from(company)
    .where(
      and(
        eq(company.organizationId, organizationId),
        isNull(company.archivedAt),
      ),
    )
    .orderBy(desc(company.createdAt), desc(company.id))
    .limit(1);
  return row ?? null;
}

/** Whether this scope has a live deal, including older closed deals. */
async function hasDeals(scope: DealScope): Promise<boolean> {
  const [row] = await db
    .select({ id: deal.id })
    .from(deal)
    .where(dealsInScope(scope))
    .limit(1);
  return Boolean(row);
}

/** The owner filter is useful only once live deals have different owners. */
async function multipleOwners(organizationId: string): Promise<boolean> {
  const owners = await db
    .selectDistinct({ ownerId: deal.ownerId })
    .from(deal)
    .where(dealsInScope({ organizationId, ownerId: null }))
    .limit(2);
  return owners.length > 1;
}

export const DashboardRepository = {
  firstCompany,
  hasDeals,
  multipleOwners,
  openByStage,
  stageOutcomes,
  createdOrClosedSince,
  closingBetween,
  biggestOpen,
};
