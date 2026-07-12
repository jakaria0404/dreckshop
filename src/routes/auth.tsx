import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { toast } from "sonner";
import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [{ title: "Login or Sign up · Dreck Shop" }],
  }),
  component: AuthPage,
});

const emailSchema = z.string().email("Enter a valid email");
const passwordSchema = z.string().min(6, "Password must be at least 6 characters");

type Mode = "login" | "signup";

function AuthPage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [mode, setMode] = useState<Mode>("login");

  useEffect(() => {
    if (!loading && user) navigate({ to: "/" });
  }, [user, loading, navigate]);

  const isLogin = mode === "login";

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <Link to="/" className="mb-6">
        <Logo />
      </Link>
      <div className="w-full max-w-md rounded-2xl border border-border bg-card/80 p-7 shadow-2xl backdrop-blur">
        <div className="mb-6 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            {isLogin ? "Login" : "Create Account"}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {isLogin ? "Welcome back to Dreck Shop" : "Join the Dreck Shop community"}
          </p>
        </div>

        {isLogin ? <LoginForm onSwitch={() => setMode("signup")} /> : <SignupForm onSwitch={() => setMode("login")} />}

        <p className="mt-4 text-center text-xs text-muted-foreground">
          {isLogin ? (
            <>
              Don't have an account?{" "}
              <button
                type="button"
                onClick={() => setMode("signup")}
                className="text-primary hover:underline"
              >
                Sign up
              </button>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => setMode("login")}
                className="text-primary hover:underline"
              >
                Login
              </button>
            </>
          )}
        </p>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-border" />
          </div>
          <div className="relative flex justify-center text-[10px] uppercase tracking-widest">
            <span className="bg-card px-3 text-muted-foreground">or continue with</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <DiscordButton />
          <GoogleButton />
        </div>
      </div>
    </div>
  );
}

function LoginForm({ onSwitch }: { onSwitch: () => void }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailParsed = emailSchema.safeParse(email.trim());
    if (!emailParsed.success) return toast.error(emailParsed.error.errors[0].message);
    if (!password) return toast.error("Enter your password");

    setSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: emailParsed.data,
      password,
    });
    setSubmitting(false);

    if (error) return toast.error(error.message);
    toast.success("Welcome back!");
    navigate({ to: "/" });
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-foreground">Email Address</label>
        <Field
          icon={<Mail className="h-4 w-4" />}
          placeholder="you@example.com"
          value={email}
          onChange={setEmail}
          type="email"
          autoComplete="email"
        />
      </div>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium text-foreground">Password</label>
          <Link to="/reset-password" className="text-xs text-primary hover:underline">
            Forgot Password?
          </Link>
        </div>
        <Field
          icon={<Lock className="h-4 w-4" />}
          placeholder="••••••••"
          value={password}
          onChange={setPassword}
          type={showPw ? "text" : "password"}
          autoComplete="current-password"
          suffix={
            <button type="button" onClick={() => setShowPw((v) => !v)} className="text-muted-foreground hover:text-foreground">
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
        />
      </div>
      <div className="grid grid-cols-2 gap-3 pt-1">
        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? "Signing in…" : "Login"}
        </Button>
        <Button type="button" variant="outline" onClick={onSwitch} className="w-full">
          Sign Up
        </Button>
      </div>
    </form>
  );
}

function SignupForm({ onSwitch }: { onSwitch: () => void }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailParsed = emailSchema.safeParse(email.trim());
    if (!emailParsed.success) return toast.error(emailParsed.error.errors[0].message);
    const pwParsed = passwordSchema.safeParse(password);
    if (!pwParsed.success) return toast.error(pwParsed.error.errors[0].message);

    setSubmitting(true);
    const { error } = await supabase.auth.signUp({
      email: emailParsed.data,
      password: pwParsed.data,
      options: { emailRedirectTo: `${window.location.origin}/` },
    });
    setSubmitting(false);

    if (error) return toast.error(error.message);
    toast.success("Account created — welcome!");
    navigate({ to: "/" });
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-foreground">Email Address</label>
        <Field
          icon={<Mail className="h-4 w-4" />}
          placeholder="you@example.com"
          value={email}
          onChange={setEmail}
          type="email"
          autoComplete="email"
        />
      </div>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium text-foreground">Password</label>
          <span className="text-xs text-muted-foreground">Min 6 characters</span>
        </div>
        <Field
          icon={<Lock className="h-4 w-4" />}
          placeholder="••••••••"
          value={password}
          onChange={setPassword}
          type={showPw ? "text" : "password"}
          autoComplete="new-password"
          suffix={
            <button type="button" onClick={() => setShowPw((v) => !v)} className="text-muted-foreground hover:text-foreground">
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
        />
      </div>
      <div className="grid grid-cols-2 gap-3 pt-1">
        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? "Creating…" : "Sign Up"}
        </Button>
        <Button type="button" variant="outline" onClick={onSwitch} className="w-full">
          Login
        </Button>
      </div>
    </form>
  );
}

function GoogleButton() {
  const [loading, setLoading] = useState(false);
  const onClick = async () => {
    setLoading(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      toast.error(result.error.message ?? "Google sign-in failed");
      setLoading(false);
      return;
    }
    if (result.redirected) return;
    window.location.href = "/";
  };

  return (
    <Button variant="outline" onClick={onClick} disabled={loading} className="w-full bg-background">
      <GoogleIcon className="mr-2 h-4 w-4" />
      {loading ? "…" : "Google"}
    </Button>
  );
}

function DiscordButton() {
  const onClick = () => {
    toast.info("Discord login coming soon");
  };
  return (
    <Button
      type="button"
      onClick={onClick}
      className="w-full bg-[#5865F2] text-white hover:bg-[#4752c4]"
    >
      <DiscordIcon className="mr-2 h-4 w-4" />
      Discord
    </Button>
  );
}

function Field({
  icon, placeholder, value, onChange, type = "text", autoComplete, suffix,
}: {
  icon: React.ReactNode;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  autoComplete?: string;
  suffix?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2 rounded-md border border-input bg-background/60 px-3 py-2.5 focus-within:border-primary">
      <span className="text-muted-foreground">{icon}</span>
      <input
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
      />
      {suffix}
    </div>
  );
}

function GoogleIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.7 1.1 7.8 3l5.7-5.7C33.6 6.1 29 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z"/>
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 16 18.9 13 24 13c3 0 5.7 1.1 7.8 3l5.7-5.7C33.6 7.1 29 5 24 5 16.3 5 9.7 9.3 6.3 14.7z"/>
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.3 35.5 26.8 36 24 36c-5.3 0-9.7-3.1-11.3-7.5l-6.5 5C9.5 39.6 16.1 44 24 44z"/>
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4-3.9 5.4l6.2 5.2C40.9 36 44 30.4 44 24c0-1.2-.1-2.3-.4-3.5z"/>
    </svg>
  );
}

function DiscordIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.317 4.369A19.79 19.79 0 0 0 16.558 3c-.2.36-.43.84-.59 1.22a18.27 18.27 0 0 0-5.487 0A12.6 12.6 0 0 0 9.88 3a19.74 19.74 0 0 0-3.76 1.37C2.69 9.46 1.76 14.42 2.23 19.31a19.9 19.9 0 0 0 6.07 3.07c.49-.67.92-1.39 1.29-2.14-.71-.27-1.39-.6-2.04-.99.17-.13.34-.26.5-.4 3.93 1.81 8.18 1.81 12.06 0 .17.14.33.27.5.4-.65.39-1.33.72-2.04.99.37.75.81 1.47 1.29 2.14a19.86 19.86 0 0 0 6.07-3.07c.55-5.68-.94-10.6-3.91-14.94zM8.68 16.06c-1.18 0-2.15-1.09-2.15-2.42 0-1.34.95-2.43 2.15-2.43 1.2 0 2.17 1.1 2.15 2.43 0 1.33-.95 2.42-2.15 2.42zm6.64 0c-1.18 0-2.15-1.09-2.15-2.42 0-1.34.95-2.43 2.15-2.43 1.2 0 2.17 1.1 2.15 2.43 0 1.33-.94 2.42-2.15 2.42z"/>
    </svg>
  );
}
