import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, ComingSoon } from "@/components/admin/page-header";

export const Route = createFileRoute("/dreck-admin/security")({ component: Page });

function Page() {
  return (
    <div>
      <PageHeader title="Security & Logs" description="Login history, API, payment, order and error logs." />
      <ComingSoon title="Activity logs" description="Detailed activity logs for admin logins, API calls, payments, orders and errors — coming in Phase 8." />
    </div>
  );
}
