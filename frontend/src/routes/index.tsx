import { createFileRoute, Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import {
  ShieldCheck, GraduationCap, BarChart3, Award, Users, ScrollText,
  ArrowRight, CheckCircle2, Sparkles, Target,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Skill Governance System — Enterprise Workforce Capability" },
      { name: "description", content: "Govern workforce learning, skills, and compliance with credit-based learning, evidence approvals, and audit-grade reporting." },
    ],
  }),
  component: Landing,
});

function Landing() {
  const { user, loading, role } = useAuth();
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b bg-card/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl overflow-hidden">
              <img src="/logo.png" alt="SGS Logo" className="h-full w-full object-contain" />
            </div>
            <div className="leading-tight">
              <p className="font-bold text-lg tracking-tight">SGS</p>
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Skill Governance</p>
            </div>
          </Link>
          <nav className="flex items-center gap-2">
            {!loading && (user ? (
              <Button asChild><Link to={`/${role}/dashboard` as any}>Open dashboard <ArrowRight className="h-4 w-4" /></Link></Button>
            ) : (
              <>
                <Button asChild variant="ghost"><Link to="/login">Sign in</Link></Button>
                <Button asChild><Link to="/signup">Get started</Link></Button>
              </>
            ))}
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden border-b">
          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-primary/10 via-background to-accent/40" />
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top_right,oklch(0.48_0.18_254/0.15),transparent_60%)]" />
          <div className="mx-auto max-w-7xl px-6 py-24 md:py-32">
            <div className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 text-primary" /> Enterprise-grade · DPDP aligned · Audit ready
            </div>
            <h1 className="mt-6 max-w-3xl text-5xl font-bold leading-[1.05] tracking-tight md:text-6xl">
              Skill Governance & Workforce Capability Intelligence
            </h1>
            <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
              A policy-driven platform that unifies learning, credits, compliance, and capability reporting — from internal training to client-required external certifications.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg"><Link to={(user ? `/${role}/dashboard` : "/signup") as any}>{user ? "Go to dashboard" : "Create your workspace"} <ArrowRight className="h-4 w-4" /></Link></Button>
              {!user && <Button asChild variant="outline" size="lg"><Link to="/login">Sign in</Link></Button>}
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-muted-foreground">
              {["Role-based access", "Immutable audit log", "Manager workflows", "External-cert costing"].map((t) => (
                <span key={t} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" /> {t}</span>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="mx-auto max-w-7xl px-6 py-20">
          <div className="mb-12 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">Platform pillars</p>
            <h2 className="mt-2 text-page-title md:text-4xl">Everything you need to govern capability at scale</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {features.map(({ i: Icon, t, d }) => (
              <div key={t} className="group rounded-xl border bg-card p-6 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-lg font-semibold">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="border-t bg-gradient-to-br from-primary/5 to-accent/30">
          <div className="mx-auto max-w-7xl px-6 py-16 text-center">
            <h2 className="text-page-title md:text-4xl">Ready to govern your workforce capability?</h2>
            <p className="mx-auto mt-3 max-w-xl text-muted-foreground">Spin up your workspace in minutes. First user becomes the admin.</p>
            <div className="mt-6 flex justify-center gap-3">
              <Button asChild size="lg"><Link to={(user ? `/${role}/dashboard` : "/signup") as any}>{user ? "Open dashboard" : "Get started free"} <ArrowRight className="h-4 w-4" /></Link></Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t bg-card">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} Skill Governance System</p>
          <p>Built for enterprise compliance</p>
        </div>
      </footer>
    </div>
  );
}

const features = [
  { i: GraduationCap, t: "Course Catalog", d: "Internal & external certifications with fixed credits that lock on publish, ensuring policy integrity." },
  { i: Award, t: "Credits & Approvals", d: "Evidence upload, manager/admin approval workflows, and an immutable credit ledger." },
  { i: BarChart3, t: "Compliance & Reports", d: "Targets, gaps, RAG status, and detailed external-cert cost reporting for finance." },
  { i: ShieldCheck, t: "Audit & Security", d: "Role-based access, DPDP-aligned controls, and a full immutable audit trail." },
  { i: Users, t: "Org Hierarchy", d: "Reporting manager structure with recursive scoping for team-level visibility and actions." },
  { i: Target, t: "Targets & Skills", d: "Set yearly credit targets per scope, track weighted skill competency, and surface gaps." },
];
