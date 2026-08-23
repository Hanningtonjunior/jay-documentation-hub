"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createSupabaseBrowserClient } from "@/lib/supabase";

export default function PortalLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"signin" | "register">("signin");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => setHydrated(true), []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
  event.preventDefault();
  setMessage(null);

  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    setMessage("Supabase is not configured yet.");
    return;
  }

  setLoading(true);
  try {
    const supabase = createSupabaseBrowserClient();
    const { error } = mode === "register"
      ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/portal` } })
      : await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setMessage(error.message);
      return;
    }

    if (mode === "register") { setMessage("Account created. Check your email to verify the address before signing in."); return; }
    const requested = new URLSearchParams(window.location.search).get("next");
    const stored = sessionStorage.getItem("redirectAfterLogin");
    const destination = [requested, stored].find(
      (value): value is string => Boolean(value?.startsWith("/") && !value.startsWith("//")),
    ) || "/portal";
    sessionStorage.removeItem("redirectAfterLogin");
    window.location.replace(destination);
  } catch {
    setMessage("Unable to sign in right now. Check your connection and try again.");
  } finally {
    setLoading(false);
  }
}
  return (
    <section className="flex min-h-[70vh] items-center justify-center bg-muted px-4 py-16">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{mode === "register" ? "Create Client Account" : "Client Portal Login"}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="grid gap-5">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" minLength={12} autoComplete={mode === "register" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} required />
            </div>
            <Button type="submit" className="w-full" disabled={loading || !hydrated}>
              {loading ? "Please wait..." : mode === "register" ? "Create Account" : "Sign In"}
            </Button>
            {mode === "register" ? <p className="text-xs leading-5 text-slate-500">By creating an account, you acknowledge the <Link className="underline" href="/policies/terms">Terms of Service</Link> and <Link className="underline" href="/policies/privacy">Privacy Policy</Link>.</p> : null}
            <div className="flex justify-between gap-4 text-sm"><button type="button" className="text-primary underline" onClick={() => { setMode(mode === "register" ? "signin" : "register"); setMessage(null); }}>{mode === "register" ? "Already registered? Sign in" : "Create an account"}</button><Link className="text-primary underline" href="/portal/reset-password">Forgot password?</Link></div>
            {message ? <p role="alert" className="text-sm text-red-600">{message}</p> : null}
          </form>
        </CardContent>
      </Card>
    </section>
  );
}
