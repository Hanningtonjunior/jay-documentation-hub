"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createSupabaseBrowserClient } from "@/lib/supabase";

export default function PortalLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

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
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setMessage(error.message);
      return;
    }

    const requested = new URLSearchParams(window.location.search).get("next");
    const stored = sessionStorage.getItem("redirectAfterLogin");
    const destination = [requested, stored].find(
      (value): value is string => Boolean(value?.startsWith("/") && !value.startsWith("//")),
    ) || "/portal";
    sessionStorage.removeItem("redirectAfterLogin");
    router.push(destination);
    router.refresh();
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
          <CardTitle>Client Portal Login</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="grid gap-5">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Signing in..." : "Sign In"}
            </Button>
            {message ? <p role="alert" className="text-sm text-red-600">{message}</p> : null}
          </form>
        </CardContent>
      </Card>
    </section>
  );
}
