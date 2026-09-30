import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/welltwin/public-shell";
import { DemoBanner, Panel } from "@/components/welltwin/primitives";
import { DEMO_EMAIL, DEMO_PASSWORD, getSession, signIn } from "@/lib/demo/auth";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in — WellTwin AI demo access" },
      {
        name: "description",
        content:
          "Sign in to the WellTwin AI prototype to explore the CSS and SRP digital twin, simulator and operator workflow.",
      },
      { property: "og:title", content: "Sign in — WellTwin AI demo access" },
      {
        property: "og:description",
        content: "Operator sign-in for the WellTwin AI control-room demo.",
      },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (getSession()) navigate({ to: "/dashboard", replace: true });
  }, [navigate]);

  function enter(asEmail: string, asPassword: string) {
    setBusy(true);
    setError(null);
    const res = signIn(asEmail, asPassword);
    if (res.ok) {
      toast.success("Demo session started", { description: "Loading the Command Center…" });
      navigate({ to: "/dashboard", replace: true });
    } else {
      setError("Invalid credentials for this demo. Use the demo credentials button below.");
      setBusy(false);
    }
  }

  function fillDemo() {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    enter(DEMO_EMAIL, DEMO_PASSWORD);
  }

  return (
    <div className="min-h-screen bg-background">
      <DemoBanner />
      <div className="panel-grid flex min-h-[calc(100vh-34px)] items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-6 flex justify-center">
            <Link to="/">
              <Logo />
            </Link>
          </div>
          <Panel title="Operator sign in" subtitle="WellTwin AI control room">
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                enter(email, password);
              }}
            >
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  placeholder="operator@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              {error ? <p className="text-xs text-destructive">{error}</p> : null}
              <Button className="w-full" size="lg" type="submit" disabled={busy}>
                {busy ? "Signing in…" : "Sign in"}
              </Button>
            </form>
            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-border" />
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">or</span>
              <div className="h-px flex-1 bg-border" />
            </div>
            <Button className="w-full" variant="outline" onClick={fillDemo} disabled={busy}>
              Use demo credentials
            </Button>
            <p className="mt-4 text-center text-[11px] text-muted-foreground">
              Demo session only · synthetic data
            </p>
          </Panel>
          <div className="mt-5 text-center">
            <Link to="/" className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground hover:text-foreground">
              ← Back to overview
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
