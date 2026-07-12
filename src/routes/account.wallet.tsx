import { createFileRoute } from "@tanstack/react-router";
import { Wallet } from "lucide-react";

export const Route = createFileRoute("/account/wallet")({
  component: WalletPage,
});

function WalletPage() {
  return (
    <div>
      <h2 className="text-lg font-semibold">My Wallet</h2>
      <p className="mt-1 text-sm text-muted-foreground">Top up balance and pay faster at checkout.</p>
      <div className="mt-6 flex items-center justify-between rounded-lg border border-border bg-background/40 p-6">
        <div>
          <p className="text-sm text-muted-foreground">Current balance</p>
          <p className="mt-1 text-3xl font-bold text-success">0৳</p>
        </div>
        <Wallet className="h-10 w-10 text-primary" />
      </div>
      <p className="mt-4 text-xs text-muted-foreground">Wallet top-up will be enabled with the payment module.</p>
    </div>
  );
}
