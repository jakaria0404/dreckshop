import { createFileRoute, redirect } from "@tanstack/react-router";

// The standalone Game Top-Up page is replaced by individual products under
// the "Top Up" category. Each game is uploaded as a product from the admin
// dashboard (G2Bulk importer) and gets its own product detail page.
export const Route = createFileRoute("/game-topup")({
  beforeLoad: () => {
    throw redirect({ to: "/category/$slug", params: { slug: "top-up" } });
  },
  component: () => null,
});
