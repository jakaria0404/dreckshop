import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Shield, Loader2, Bell, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useRoles } from "@/hooks/use-role";
import { signInAdminAccess } from "@/lib/admin-auth.functions";
import { useOrderNotifications } from "@/hooks/use-order-notifications";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export const Route = createFileRoute("/dreck-admin")({
  head: () => ({
    meta: [
      { title: "Admin · Dreck Shop" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminGate,
});

function AdminGate() {
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, isOwner, loading: rolesLoading } = useRoles();

  if (authLoading || (user && rolesLoading)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950">
        <Loader2 className="h-6 w-6 animate-spin text-yellow-400" />
      </div>
    );
  }
  if (!user) return <AdminLogin />;
  if (!isAdmin) return <NotAuthorized />;
  return <AdminShell email={user.email} isOwner={isOwner} />;
}

function AdminLogin() {
  const navigate = useNavigate();
  const signInAdmin = useServerFn(signInAdminAccess);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrMsg(null);
    setBusy(true);
    try {
      const result = await signInAdmin({ data: { email, password, code } });
      const { error } = await supabase.auth.setSession({
        access_token: result.accessToken,
        refresh_token: result.refreshToken,
      });
      if (error) throw error;
      toast.success("Signed in");
      navigate({ to: "/dreck-admin" });
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Admin sign-in failed.";
      setErrMsg(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-slate-900 p-8 shadow-2xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-lg bg-yellow-400/10 p-2">
            <Shield className="h-6 w-6 text-yellow-400" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-white">Admin Access</h1>
            <p className="text-xs text-slate-400">Restricted area · Authorized staff only</p>
          </div>
        </div>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <Label htmlFor="ae" className="text-slate-300">Email</Label>
            <Input id="ae" type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
              className="bg-slate-800 border-slate-700 text-white" />
          </div>
          <div>
            <Label htmlFor="ap" className="text-slate-300">Password</Label>
            <Input id="ap" type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
              className="bg-slate-800 border-slate-700 text-white" />
          </div>
          <div>
            <Label htmlFor="ac" className="text-slate-300">Admin secret code</Label>
            <Input id="ac" type="password" required inputMode="numeric" autoComplete="off"
              placeholder="Enter secret code"
              value={code} onChange={(e) => setCode(e.target.value)}
              className="bg-slate-800 border-slate-700 text-white tracking-widest" />
            <p className="mt-1 text-xs text-slate-500">Required for every admin sign-in.</p>
          </div>
          <Button type="submit" disabled={busy} className="w-full bg-yellow-400 text-slate-900 hover:bg-yellow-300">
            {busy ? "Signing in…" : "Sign in"}
          </Button>
          {errMsg && (
            <p className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {errMsg}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}

function NotAuthorized() {
  const navigate = useNavigate();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 text-center">
      <Shield className="mb-4 h-12 w-12 text-red-500" />
      <h1 className="text-2xl font-bold text-white">Access Denied</h1>
      <p className="mt-2 text-sm text-slate-400">You don't have permission to access the admin panel.</p>
      <div className="mt-6 flex gap-2">
        <Button variant="outline" onClick={() => supabase.auth.signOut()}>Sign out</Button>
        <Button onClick={() => navigate({ to: "/" })} className="bg-yellow-400 text-slate-900 hover:bg-yellow-300">
          Back to site
        </Button>
      </div>
    </div>
  );
}

function AdminShell({ email, isOwner }: { email?: string | null; isOwner: boolean }) {
  useOrderNotifications(true);
  return (
    <div className="dark min-h-screen bg-slate-950 text-slate-100">
      <SidebarProvider>
        <div className="flex min-h-screen w-full bg-slate-950">
          <AdminSidebar email={email} isOwner={isOwner} />

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-white/10 bg-slate-950/95 px-4 backdrop-blur">
              <SidebarTrigger className="text-slate-300" />
              <div className="relative hidden flex-1 max-w-md md:block">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <Input
                  placeholder="Search orders, products, customers…"
                  className="border-white/10 bg-slate-900 pl-9 text-sm text-white placeholder:text-slate-500"
                />
              </div>
              <div className="ml-auto flex items-center gap-2">
                <Button variant="ghost" size="icon" className="relative text-slate-300">
                  <Bell className="h-5 w-5" />
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-yellow-400" />
                </Button>
              </div>
            </header>

            <main className="flex-1 overflow-x-hidden bg-slate-950 p-4 sm:p-6 lg:p-8">
              <Outlet />
            </main>
          </div>
        </div>
      </SidebarProvider>
    </div>
  );
}
