import { Link } from "@tanstack/react-router";
import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { useEffect, type ReactNode } from "react";
import { Spinner } from "@/client/components/optic";

type PageButtonProps = {
  page: number;
  disabled: boolean;
  label: string;
  children: ReactNode;
  onPageChange: (nextPage: number) => void;
};

type Props = {
  page: number;
  pageSize: number;
  /** Null while the first page loads. */
  totalCount: number | null;
  /** What the rows are, for the count: { one: "contact", many: "contacts" }. */
  noun: { one: string; many: string };
  isLoading?: boolean;
  onPageChange: (nextPage: number) => void;
  /** Render prev/next as links, for pages whose number lives in the URL. */
  renderPageButton?: (props: PageButtonProps) => ReactNode;
  /** Beside the row count: a figure about the rows, such as their total. */
  meta?: ReactNode;
};

const PAGE_BUTTON = "o-btn o-btn-quiet o-sm o-icon-btn";

/**
 * A record list's foot, as Optic's results panels end: the rows on this page
 * of how many, then previous and next with "2 / 5" between them.
 */
export function TablePagination({
  page,
  pageSize,
  totalCount,
  noun,
  isLoading = false,
  onPageChange,
  renderPageButton = PageButton,
  meta,
}: Props) {
  const totalPages =
    totalCount != null ? Math.max(1, Math.ceil(totalCount / pageSize)) : null;
  const isOutOfRange = totalPages != null && page > totalPages;
  const currentPage = isOutOfRange ? totalPages : page;
  const canGoPrev = currentPage > 1;
  const canGoNext = totalPages != null && currentPage < totalPages;
  // A single page has nowhere to go: the count alone says where you are.
  const hasPages = canGoPrev || canGoNext;

  // A page can fall past the end when rows are removed or a stale URL is
  // opened. Move to the last page instead of showing an empty table.
  useEffect(() => {
    if (isOutOfRange && !isLoading) onPageChange(currentPage);
  }, [currentPage, isLoading, isOutOfRange, onPageChange]);

  // An empty table has no pages to show.
  if (totalCount === 0) return null;

  return (
    <footer className="o-res-foot">
      <span className="o-crm-foot-count">
        <span className="o-tnum">
          {formatRange(currentPage, pageSize, totalCount, noun)}
        </span>
        {meta ? (
          <>
            <span aria-hidden>·</span>
            {meta}
          </>
        ) : null}
        {isLoading ? <Spinner size="xs" /> : null}
      </span>

      {hasPages && totalPages != null ? (
        <div className="o-right">
          <div className="o-pager">
            {renderPageButton({
              page: currentPage - 1,
              disabled: !canGoPrev || isLoading,
              label: "Previous page",
              children: <CaretLeftIcon aria-hidden />,
              onPageChange,
            })}
            <span className="o-pg">
              {currentPage} / {totalPages}
            </span>
            {renderPageButton({
              page: currentPage + 1,
              disabled: !canGoNext || isLoading,
              label: "Next page",
              children: <CaretRightIcon aria-hidden />,
              onPageChange,
            })}
          </div>
        </div>
      ) : null}
    </footer>
  );
}

function PageButton({
  page,
  disabled,
  label,
  children,
  onPageChange,
}: PageButtonProps) {
  return (
    <button
      type="button"
      className={PAGE_BUTTON}
      aria-label={label}
      disabled={disabled}
      onClick={() => onPageChange(page)}
    >
      {children}
    </button>
  );
}

/**
 * Prev and next as links to their page in the URL's `page` (none for the
 * first), for lists whose page lives there: each page is then a step the
 * browser's Back returns to.
 */
export function PageLink(props: PageButtonProps) {
  const { page, disabled, label, children } = props;
  if (disabled) return <PageButton {...props} />;
  return (
    <Link
      to="."
      search={(prev) => ({ ...prev, page: page > 1 ? page : undefined })}
      className={PAGE_BUTTON}
      aria-label={label}
    >
      {children}
    </Link>
  );
}

function formatRange(
  page: number,
  pageSize: number,
  totalCount: number | null,
  noun: { one: string; many: string },
) {
  const start = (page - 1) * pageSize + 1;
  const pageEnd = start + pageSize - 1;
  if (totalCount == null) {
    return `${start.toLocaleString()}–${pageEnd.toLocaleString()}`;
  }
  if (totalCount <= pageSize && page === 1) {
    return `${totalCount.toLocaleString()} ${totalCount === 1 ? noun.one : noun.many}`;
  }
  const end = Math.min(totalCount, pageEnd);
  return `${start.toLocaleString()}–${end.toLocaleString()} of ${totalCount.toLocaleString()} ${noun.many}`;
}
