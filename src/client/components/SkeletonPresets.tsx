import { PageFrame } from "@/client/components/optic";

// Loading shapes in Optic's ghosts: the real page replaces them without a jump.

const ROW_WIDTHS = [64, 48, 72, 56, 40, 60];

/** A panel of ghost lines, for a section whose data has not arrived. */
export function SkeletonCard() {
  return (
    <section className="o-panel o-thick o-cast o-crm-loading" aria-busy>
      {ROW_WIDTHS.map((width, index) => (
        <span key={index} className="o-ghost" style={{ width: `${width}%` }} />
      ))}
    </section>
  );
}

/** A whole page whose data has not arrived: a ghost title over a panel. */
export function SkeletonPage() {
  return (
    <div className="o-crm-page">
      <PageFrame
        head={
          <header className="o-page-head" aria-busy>
            <span className="o-ghost o-crm-loading-title" />
          </header>
        }
      >
        <SkeletonCard />
      </PageFrame>
    </div>
  );
}
