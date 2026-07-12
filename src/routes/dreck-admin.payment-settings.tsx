import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, ComingSoon } from "@/components/admin/page-header";

export const Route = createFileRoute("/dreck-admin/payment-settings")({ component: Page });

function Page() {
  return (
    <div>
      <PageHeader title="Payment Settings" description="Configure pay.dreckshop.com integration." />
      <ComingSoon title="Payment settings" description="API key, success/cancel URLs, webhook URL and Verify-API test — coming in Phase 8." />
    </div>
  );
}
