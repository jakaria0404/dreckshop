import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Crown, Shield, Trash2, UserPlus, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useRoles } from "@/hooks/use-role";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { createAdminAccount } from "@/lib/admin-auth.functions";

export const Route = createFileRoute("/dreck-admin/admins")({
  component: ManageAdmins,
});

type Staff = {
  user_id: string;
  email: string | null;
  full_name: string | null;
  role: "owner" | "admin";
  created_at: string;
};

function ManageAdmins() {
  const { isOwner } = useRoles();
  const [staff, setStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [busy, setBusy] = useState(false);
  const createAdmin = useServerFn(createAdminAccount);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase.rpc("list_staff");
    if (error) toast.error(error.message);
    else setStaff((data ?? []) as Staff[]);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  if (!isOwner) {
    return (
      <div className="rounded-xl border border-white/10 bg-slate-900 p-8 text-center">
        <Shield className="mx-auto mb-3 h-10 w-10 text-red-500" />
        <p className="text-sm text-slate-300">Only the owner can manage admins.</p>
      </div>
    );
  }

  async function grant(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await createAdmin({ data: { email: email.trim(), password, fullName: fullName.trim() } });
      toast.success(`${res.email} is now an admin`);
      setEmail("");
      setPassword("");
      setFullName("");
      load();
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to create admin");
    } finally {
      setBusy(false);
    }
  }

  async function revoke(userId: string, label: string) {
    if (!confirm(`Remove admin access for ${label}?`)) return;
    const { error } = await supabase.rpc("owner_revoke_admin", { _user_id: userId });
    if (error) toast.error(error.message);
    else {
      toast.success("Admin removed");
      load();
    }
  }

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold">Manage Admins</h1>
      <p className="mb-6 text-sm text-slate-400">Only the owner can add or remove admins.</p>

      <div className="mb-6 rounded-xl border border-white/10 bg-slate-900 p-6">
        <h2 className="mb-3 flex items-center gap-2 font-semibold">
          <UserPlus className="h-4 w-4 text-yellow-400" /> Create admin account
        </h2>
        <form onSubmit={grant} className="grid gap-3 sm:grid-cols-2">
          <Input
            type="email"
            required
            placeholder="admin@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="bg-slate-800 border-slate-700 text-white"
          />
          <Input
            type="text"
            placeholder="Full name (optional)"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="bg-slate-800 border-slate-700 text-white"
          />
          <Input
            type="password"
            required
            minLength={6}
            placeholder="Password (min 6 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="bg-slate-800 border-slate-700 text-white sm:col-span-2"
          />
          <Button
            type="submit"
            disabled={busy}
            className="bg-yellow-400 text-slate-900 hover:bg-yellow-300 sm:col-span-2"
          >
            {busy ? "Creating…" : "Create admin"}
          </Button>
        </form>
        <p className="mt-2 text-xs text-slate-500">
          Sets the password for an existing user, or creates a new admin account if the email doesn't exist yet.
        </p>
      </div>


      <div className="rounded-xl border border-white/10 bg-slate-900">
        <div className="border-b border-white/10 px-6 py-4 font-semibold">Staff</div>
        {loading ? (
          <div className="flex items-center justify-center p-8">
            <Loader2 className="h-5 w-5 animate-spin text-yellow-400" />
          </div>
        ) : (
          <ul className="divide-y divide-white/10">
            {staff.map((s) => (
              <li key={s.user_id + s.role} className="flex items-center justify-between gap-3 px-6 py-4">
                <div className="flex items-center gap-3">
                  {s.role === "owner" ? (
                    <Crown className="h-5 w-5 text-yellow-400" />
                  ) : (
                    <Shield className="h-5 w-5 text-slate-400" />
                  )}
                  <div>
                    <div className="text-sm font-medium">{s.full_name || s.email}</div>
                    <div className="text-xs text-slate-400">{s.email}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      s.role === "owner"
                        ? "bg-yellow-400/15 text-yellow-300"
                        : "bg-slate-700 text-slate-200"
                    }`}
                  >
                    {s.role}
                  </span>
                  {s.role === "admin" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-400 hover:bg-red-500/10 hover:text-red-300"
                      onClick={() => revoke(s.user_id, s.email || "")}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
