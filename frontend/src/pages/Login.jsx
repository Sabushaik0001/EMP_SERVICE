import React, { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { Sparkles, Loader2, ArrowRight } from "lucide-react";
import { useAuth } from "../auth";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Card, CardContent } from "../components/ui/card";
import ThemeToggle from "../components/ThemeToggle";

const demoAccounts = [
  { label: "Admin", email: "admin@parabola9.com", password: "admin123" },
  { label: "Team Lead", email: "lead.alpha@parabola9.com", password: "lead123" },
  { label: "Employee", email: "eve@parabola9.com", password: "emp123" },
];

export default function Login() {
  const { user, login, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("admin@parabola9.com");
  const [password, setPassword] = useState("admin123");
  const [error, setError] = useState("");

  if (user) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await login(email, password);
      navigate("/");
    } catch (err) {
      setError(err?.response?.data?.detail || "Login failed");
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 overflow-hidden">
      <div className="pointer-events-none absolute inset-0 grid-bg opacity-40" />
      <div className="pointer-events-none absolute -top-40 -left-40 h-[28rem] w-[28rem] rounded-full bg-primary/40 blur-3xl animate-float" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 h-[32rem] w-[32rem] rounded-full bg-secondary/40 blur-3xl animate-float" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-96 w-96 rounded-full bg-accent/30 blur-3xl" />

      <div className="absolute top-4 right-4 z-10">
        <ThemeToggle />
      </div>

      <div className="relative z-10 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2.5 mb-4">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-primary via-accent to-secondary grid place-items-center shadow-neon animate-neon-pulse">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight">
            <span className="gradient-text neon-text">Parabola9</span>
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Employment Portal · sign in to continue
          </p>
        </div>

        <Card glow className="border-primary/30">
          <CardContent className="p-6">
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@parabola9.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>

              {error && (
                <div className="text-sm rounded-lg border border-destructive/50 bg-destructive/10 text-destructive px-3 py-2">
                  {error}
                </div>
              )}

              <Button type="submit" variant="neon" size="lg" className="w-full" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Enter <ArrowRight className="h-4 w-4" /></>}
              </Button>
            </form>

            <div className="mt-6 pt-5 border-t border-border/60">
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-2 font-bold">
                Demo accounts
              </div>
              <div className="grid grid-cols-3 gap-2">
                {demoAccounts.map((d) => (
                  <button
                    key={d.email}
                    type="button"
                    onClick={() => {
                      setEmail(d.email);
                      setPassword(d.password);
                    }}
                    className="rounded-lg border border-border/70 hover:border-primary/60 hover:bg-primary/5 px-2 py-2 text-xs font-semibold transition-all"
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          © Parabola9 India · Internal HRMS
        </p>
      </div>
    </div>
  );
}
