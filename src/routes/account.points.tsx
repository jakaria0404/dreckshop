import { createFileRoute } from "@tanstack/react-router";
import { Star } from "lucide-react";

export const Route = createFileRoute("/account/points")({
  component: PointsPage,
});

function PointsPage() {
  return (
    <div>
      <h2 className="text-lg font-semibold">My Points</h2>
      <div className="mt-6 flex items-center justify-between rounded-lg border border-border bg-background/40 p-6">
        <div>
          <p className="text-sm text-muted-foreground">Reward points</p>
          <p className="mt-1 text-3xl font-bold text-primary">0</p>
        </div>
        <Star className="h-10 w-10 text-primary" />
      </div>
      <p className="mt-4 text-xs text-muted-foreground">Earn points on every order. Redeem on checkout.</p>
    </div>
  );
}
