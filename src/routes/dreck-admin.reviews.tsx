import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, ComingSoon } from "@/components/admin/page-header";

export const Route = createFileRoute("/dreck-admin/reviews")({ component: Page });

function Page() {
  return (
    <div>
      <PageHeader title="Reviews" description="Website, Facebook, Trustpilot and customer reviews." />
      <ComingSoon title="Review manager" description="Approve, reject or delete reviews across every source — coming in Phase 6." />
    </div>
  );
}
