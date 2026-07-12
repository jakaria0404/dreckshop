import { createFileRoute, Link, Outlet, useNavigate, useLocation } from "@tanstack/react-router";
import { useEffect } from "react";
import {
  Package,
  Wallet,
  Settings,
  KeyRound,
  Star,
  MapPin,
  LogOut,
  Heart,
} from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/account")({
  head: () => ({ meta: [{ title: "My Account · Dreck Shop" }] }),
  component: AccountLayout,
});

const NAV = [
  { to: "/account/orders", label: "My Orders", icon: Package },
  { to: "/account/wallet", label: "My Wallet", icon: Wallet },
  { to: "/account/profile", label: "My Profile", icon: Settings },
  { to: "/account/change-password", label: "Change Password", icon: KeyRound },
  { to: "/account/points", label: "My Points", icon: Star },
  { to: "/account/addresses", label: "Addresses", icon: MapPin },
  { to: "/account/wishlist", label: "Wishlist", icon: Heart },
] as const;

function AccountLayout() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [user, loading, navigate]);

  const onSignOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  };

  return (
    <SiteLayout>
      <div className="mx-auto max-w-[1280px] px-4 py-8">
        <h1 className="mb-6 text-2xl font-semibold">My Account</h1>
        <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
          <aside className="rounded-xl border border-border bg-card p-3 lg:sticky lg:top-32 lg:self-start">
            <nav className="flex flex-col gap-1">
              {NAV.map(({ to, label, icon: Icon }) => {
                const active = location.pathname === to;
                return (
                  <Link
                    key={to}
                    to={to}
                    className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition ${
                      active
                        ? "bg-primary/15 text-primary"
                        : "text-foreground/80 hover:bg-muted/40 hover:text-foreground"
                    }`}
                  >
                    <Icon className="h-4 w-4" /> {label}
                  </Link>
                );
              })}
              <button
                onClick={onSignOut}
                className="mt-1 flex items-center gap-3 rounded-md px-3 py-2.5 text-sm text-destructive hover:bg-destructive/10"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            </nav>
          </aside>
          <section className="rounded-xl border border-border bg-card p-6">
            <Outlet />
          </section>
        </div>
      </div>
    </SiteLayout>
  );
}
