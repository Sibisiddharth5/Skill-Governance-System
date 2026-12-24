import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/lib/auth";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ShieldCheck } from "lucide-react";
import type { AppRole } from "@/lib/auth";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Sign in — SGS" }] }),
  component: LoginPage,
});

function primaryRole(roles: AppRole[]): AppRole {
  if (roles.includes("admin"))    return "admin";
  if (roles.includes("manager"))  return "manager";
  if (roles.includes("employee")) return "employee";
  return "intern";
}

function LoginPage() {
  const nav = useNavigate();
  const { setAuthToken } = useAuth();
  const [email, setEmail]   = useState("");
  const [pwd, setPwd]       = useState("");
  const [busy, setBusy]     = useState(false);
  const [mfaToken, setMfaToken] = useState<string | null>(null);
  const [mfaCode, setMfaCode]   = useState("");

  async function finishLogin(data: { access_token: string; refresh_token?: string }) {
    if (data.refresh_token) localStorage.setItem("sgs_refresh", data.refresh_token);
    await setAuthToken(data.access_token);
    const me = await apiFetch<{ roles: AppRole[] }>("/api/auth/me");
    const role = primaryRole(me.roles ?? []);
    toast.success("Welcome back");
    nav({ to: `/${role}/dashboard` as any });
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const data = await apiFetch<any>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password: pwd }),
      });
      if (data.mfa_required) {
        setMfaToken(data.mfa_token);
        return;
      }
      await finishLogin(data);
    } catch (err: any) {
      toast.error(err.message || "Failed to sign in");
    } finally {
      setBusy(false);
    }
  }

  async function submitMfa(e: FormEvent) {
    e.preventDefault();
    if (!mfaToken) return;
    setBusy(true);
    try {
      const data = await apiFetch<any>("/api/auth/mfa/verify", {
        method: "POST",
        body: JSON.stringify({ mfa_token: mfaToken, code: mfaCode }),
      });
      await finishLogin(data);
    } catch (err: any) {
      toast.error(err.message || "Invalid code");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background to-accent/40 px-4">
      <div className="w-full max-w-sm rounded-2xl border bg-card p-8 shadow-lg">
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl overflow-hidden border bg-background p-1 shadow-xs">
            <img src="/logo.png" alt="SGS Logo" className="h-full w-full object-contain" onError={(e) => {
              (e.target as HTMLElement).style.display = 'none';
            }} />
          </div>
          <div>
            <p className="font-bold text-lg tracking-tight">SGS</p>
            <p className="text-xs uppercase tracking-wider text-muted-foreground">Skill Governance</p>
          </div>
        </div>

        <h1 className="text-2xl font-bold">Sign in</h1>
        <p className="mt-1 text-sm text-muted-foreground">You will be redirected to your role portal.</p>

        {mfaToken ? (
          <form onSubmit={submitMfa} className="mt-6 space-y-4">
            <div>
              <Label htmlFor="mfa">Authenticator code</Label>
              <Input id="mfa" inputMode="numeric" autoComplete="one-time-code" autoFocus
                placeholder="123456" maxLength={6}
                value={mfaCode} onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ""))} />
              <p className="mt-1 text-xs text-muted-foreground">Enter the 6-digit code from your authenticator app.</p>
            </div>
            <Button type="submit" className="w-full" disabled={busy || mfaCode.length !== 6}>
              {busy ? "Verifying…" : "Verify"}
            </Button>
            <Button type="button" variant="ghost" className="w-full" onClick={() => { setMfaToken(null); setMfaCode(""); }}>
              Back to sign in
            </Button>
          </form>
        ) : (
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" required autoComplete="email"
              value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="pwd">Password</Label>
            <Input id="pwd" type="password" required autoComplete="current-password"
              value={pwd} onChange={(e) => setPwd(e.target.value)} />
          </div>
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </Button>
        </form>
        )}

        <p className="mt-4 text-center text-sm text-muted-foreground">
          No account?{" "}
          <Link to="/signup" className="text-primary hover:underline">Create one</Link>
        </p>
      </div>
    </div>
  );
}
