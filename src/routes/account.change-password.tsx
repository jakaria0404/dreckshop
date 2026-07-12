import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/account/change-password")({
  component: ChangePasswordPage,
});

function ChangePasswordPage() {
  const { user } = useAuth();
  const [current, setCurrent] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [saving, setSaving] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.email) return toast.error("You must be signed in");
    if (!current) return toast.error("Enter your current password");
    if (pw.length < 6) return toast.error("New password must be at least 6 characters");
    if (pw !== pw2) return toast.error("Passwords do not match");

    setSaving(true);
    // Verify current password by re-authenticating
    const { error: signInErr } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: current,
    });
    if (signInErr) {
      setSaving(false);
      return toast.error("Current password is incorrect");
    }
    const { error } = await supabase.auth.updateUser({ password: pw });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Password updated");
    setCurrent(""); setPw(""); setPw2("");
  };

  return (
    <div>
      <h2 className="text-lg font-semibold">Change Password</h2>
      <p className="mt-1 text-sm text-muted-foreground">Enter your current password, then choose a new one.</p>
      <form onSubmit={onSubmit} className="mt-6 max-w-md space-y-4">
        <Field label="Current password" value={current} onChange={setCurrent} />
        <Field label="New password" value={pw} onChange={setPw} />
        <Field label="Confirm new password" value={pw2} onChange={setPw2} />
        <Button type="submit" disabled={saving}>
          {saving ? "Updating…" : "Update password"}
        </Button>
      </form>
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-muted-foreground">{label}</span>
      <input
        type="password"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-md border border-input bg-background/40 px-3 py-2.5 text-sm focus:border-primary focus:outline-none"
      />
    </label>
  );
}
