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

export const Route = createFileRoute("/signup")({
  head: () => ({ meta: [{ title: "Create account — SGS" }] }),
  component: SignupPage,
});

function primaryRole(roles: AppRole[]): AppRole {
  if (roles.includes("admin"))    return "admin";
  if (roles.includes("manager"))  return "manager";
  if (roles.includes("employee")) return "employee";
  return "intern";
}

function SignupPage() {
  const nav = useNavigate();
  const { setAuthToken } = useAuth();
  const [name, setName]   = useState("");
  const [email, setEmail] = useState("");
  const [pwd, setPwd]     = useState("");
  const [busy, setBusy]   = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const data = await apiFetch<{ access_token: string; refresh_token?: string }>("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify({ email, password: pwd, full_name: name }),
      });
      if (data.refresh_token) localStorage.setItem("sgs_refresh", data.refresh_token);
      await setAuthToken(data.access_token);

      const me = await apiFetch<{ roles: AppRole[] }>("/api/auth/me");
      const role = primaryRole(me.roles ?? []);

      toast.success("Account created");
      nav({ to: `/${role}/dashboard` as any });
    } catch (err: any) {
      toast.error(err.message || "Failed to create account");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background to-accent/40 px-4">
      <div className="w-full max-w-sm rounded-2xl border bg-card p-8 shadow-lg">
        <div className="flex items-center gap-2 mb-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="font-semibold tracking-tight">SGS</p>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Skill Governance</p>
          </div>
        </div>

        <h1 className="text-2xl font-bold">Create account</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          The first account becomes the workspace admin.
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <Label htmlFor="n">Full name</Label>
            <Input id="n" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="e">Work email</Label>
            <Input id="e" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="p">Password</Label>
            <Input id="p" type="password" required minLength={8}
              value={pwd} onChange={(e) => setPwd(e.target.value)} />
          </div>
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Creating…" : "Create account"}
          </Button>
        </form>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          Have an account?{" "}
          <Link to="/login" className="text-primary hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
