"use client";

import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("code");
    if (!code) return;
    void (async () => {
      try {
        const { error } = await createSupabaseBrowserClient().auth.exchangeCodeForSession(code);
        if (error) throw error;
        setRecoveryMode(true);
        window.history.replaceState({}, "", "/admin/reset-password");
      } catch {
        setMessage("This recovery link is invalid or has expired. Request a new one.");
      }
    })();
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      setMessage("Password recovery is not configured.");
      return;
    }
    if (recoveryMode && (password.length < 12 || password !== confirmPassword)) {
      setMessage(password.length < 12 ? "Use at least 12 characters." : "Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      if (recoveryMode) {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setMessage("Password updated. You can now sign in.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/admin/reset-password` });
        if (error) throw error;
        setMessage("Password reset email sent. Check your inbox.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Password recovery failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="bg-muted px-4 py-16">
      <Card className="mx-auto max-w-md">
        <CardHeader><CardTitle>{recoveryMode ? "Choose a New Password" : "Reset Password"}</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            {recoveryMode ? <>
              <div><Label htmlFor="password">New password</Label><Input id="password" className="mt-1" type="password" minLength={12} value={password} onChange={(event) => setPassword(event.target.value)} required /></div>
              <div><Label htmlFor="confirmPassword">Confirm password</Label><Input id="confirmPassword" className="mt-1" type="password" minLength={12} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required /></div>
            </> : <div><Label htmlFor="email">Email</Label><Input id="email" className="mt-1" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></div>}
            <Button type="submit" disabled={loading}>{loading ? "Please wait..." : recoveryMode ? "Update Password" : "Send Reset Email"}</Button>
            {message ? <p role="status" aria-live="polite" className="text-sm text-slate-600">{message}</p> : null}
          </form>
        </CardContent>
      </Card>
    </section>
  );
}
