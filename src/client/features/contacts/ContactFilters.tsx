import { useEffect, useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import {
  BriefcaseIcon,
  BuildingsIcon,
  StackIcon,
  ShapesIcon,
} from "@phosphor-icons/react";
import {
  countsFor,
  type ListFilter,
} from "@/client/components/table/FiltersMenu";
import {
  companyOptionsQueryOptions,
  companyQueryOptions,
} from "@/client/features/companies/companyQueries";
import type { ContactListSearch } from "@/client/features/contacts/contactSearch";
import {
  activityFilter,
  chosen,
  valueOptions,
} from "@/client/features/records/ListFilters";
import { NO_COMPANY } from "@/types/schemas/contacts";
import { FACET_FILTER_MAX, type FacetCounts } from "@/types/schemas/records";

const SEARCH_DELAY_MS = 250;

/**
 * The contacts list's own filters, after the owner: their company (or
 * none), title, seniority, persona, and how recently anything happened.
 */
export function useContactFilters(
  search: ContactListSearch,
  onSearchChange: (update: Partial<ContactListSearch>) => void,
  facetCounts: FacetCounts | undefined,
): ListFilter[] {
  const titles = countsFor(facetCounts, "title");
  const seniorities = countsFor(facetCounts, "seniority");
  const personas = countsFor(facetCounts, "persona");
  const company = useCompanyFilter(
    search.company ?? [],
    countsFor(facetCounts, "company"),
    (values) => onSearchChange({ company: chosen(values), page: undefined }),
  );
  return [
    company,
    {
      key: "title",
      label: "Title",
      icon: BriefcaseIcon,
      options: valueOptions(titles),
      counts: titles,
      value: search.title ?? [],
      max: FACET_FILTER_MAX,
      onChange: (title) =>
        onSearchChange({ title: chosen(title), page: undefined }),
    },
    {
      key: "seniority",
      label: "Seniority",
      icon: StackIcon,
      options: valueOptions(seniorities),
      counts: seniorities,
      value: search.seniority ?? [],
      max: FACET_FILTER_MAX,
      onChange: (seniority) =>
        onSearchChange({ seniority: chosen(seniority), page: undefined }),
    },
    {
      key: "persona",
      label: "Persona",
      icon: ShapesIcon,
      options: valueOptions(personas),
      counts: personas,
      value: search.persona ?? [],
      max: FACET_FILTER_MAX,
      onChange: (persona) =>
        onSearchChange({ persona: chosen(persona), page: undefined }),
    },
    activityFilter({
      value: search.activity,
      counts: countsFor(facetCounts, "activity"),
      onChange: (activity) => onSearchChange({ activity, page: undefined }),
    }),
  ];
}

/**
 * Contacts at any of the chosen companies, or at none: the companies are
 * searched on the server as you type, the chosen ones named by their own
 * records. Of those, it offers the ones the list's search finds contacts at.
 */
function useCompanyFilter(
  value: string[],
  counts: Record<string, number> | undefined,
  onChange: (next: string[]) => void,
): ListFilter {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(
      () => setQuery(input.trim()),
      SEARCH_DELAY_MS,
    );
    return () => window.clearTimeout(timer);
  }, [input]);
  const found = useQuery(companyOptionsQueryOptions(query));
  const chosenCompanies = useQueries({
    queries: value
      .filter((id) => id !== NO_COMPANY)
      .map((id) => companyQueryOptions(id)),
  });
  const names = new Map<string, string>();
  for (const company of found.data ?? []) names.set(company.id, company.name);
  for (const { data } of chosenCompanies) {
    if (data) names.set(data.id, data.name);
  }
  const options = [
    ...(query && !value.includes(NO_COMPANY)
      ? []
      : [{ value: NO_COMPANY, label: "No company" }]),
    ...value.flatMap((id) => {
      const name = names.get(id);
      return name ? [{ value: id, label: name }] : [];
    }),
    ...(found.data ?? [])
      .filter((company) => !value.includes(company.id))
      .map((company) => ({ value: company.id, label: company.name })),
  ];
  return {
    key: "company",
    label: "Company",
    icon: BuildingsIcon,
    options,
    counts,
    value,
    max: FACET_FILTER_MAX,
    onChange,
    onSearch: setInput,
    searching: found.isFetching || input.trim() !== query,
    emptyLabel: "No company matches.",
  };
}
