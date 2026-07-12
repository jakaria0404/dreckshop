import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, ComingSoon } from "@/components/admin/page-header";

export const Route = createFileRoute("/dreck-admin/marketing")({ component: Page });

function Page() {
  return (
    <div>
      <PageHeader title="Marketing" description="Banners, countdown offers, featured and recommended products." />
      <ComingSoon title="Marketing tools" description="Homepage banners, countdown offers, special offers and product highlights — coming in Phase 6." />
    </div>
  );
}
