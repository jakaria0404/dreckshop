import { createFileRoute, Link, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/account/")({
  beforeLoad: () => {
    throw redirect({ to: "/account/orders" });
  },
  component: () => <Link to="/account/orders">Open My Orders</Link>,
});
