import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, ComingSoon } from "@/components/admin/page-header";

export const Route = createFileRoute("/dreck-admin/reports")({ component: Page });

function Page() {
  return (
    <div>
      <PageHeader title="Reports" description="Sales performance and top products." />
      <ComingSoon title="Reports & analytics" description="Today/week/month sales, revenue, orders, customers and top-selling products with charts — coming in Phase 7." />
    </div>
  );
}
