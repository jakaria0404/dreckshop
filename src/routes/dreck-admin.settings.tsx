import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, ComingSoon } from "@/components/admin/page-header";

export const Route = createFileRoute("/dreck-admin/settings")({ component: Page });

function Page() {
  return (
    <div>
      <PageHeader title="Website Settings" description="Branding, footer, social links and policies." />
      <ComingSoon title="Website settings" description="Logo, favicon, colors, header/footer, social links, contact info, T&C and Privacy — coming in Phase 8." />
    </div>
  );
}
