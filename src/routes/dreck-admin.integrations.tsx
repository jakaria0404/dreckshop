import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, ComingSoon } from "@/components/admin/page-header";

export const Route = createFileRoute("/dreck-admin/integrations")({ component: Page });

function Page() {
  return (
    <div>
      <PageHeader title="API Integrations" description="G2Bulk, XRORX Proxy and future APIs." />
      <ComingSoon title="API integrations" description="Enable/disable connectors, manage API keys and test connections — coming in Phase 8." />
    </div>
  );
}
