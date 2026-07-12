import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, ComingSoon } from "@/components/admin/page-header";

export const Route = createFileRoute("/dreck-admin/notifications")({ component: Page });

function Page() {
  return (
    <div>
      <PageHeader title="Notifications" description="Live order alerts and system notifications." />
      <ComingSoon title="Notifications" description="Realtime order popups, sound alerts and notification history — coming in Phase 7." />
    </div>
  );
}
