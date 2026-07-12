import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, ComingSoon } from "@/components/admin/page-header";

export const Route = createFileRoute("/dreck-admin/wallet")({ component: Page });

function Page() {
  return (
    <div>
      <PageHeader title="Wallet" description="Customer wallet balances and transaction history." />
      <ComingSoon title="Wallet module" description="View customer wallets, add or remove balance and inspect transactions — coming in Phase 5." />
    </div>
  );
}
