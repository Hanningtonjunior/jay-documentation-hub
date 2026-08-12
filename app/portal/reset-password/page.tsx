"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createSupabaseBrowserClient } from "@/lib/supabase";

export default function PortalResetPasswordPage() {
  const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [confirm, setConfirm] = useState(""); const [recovery, setRecovery] = useState(false); const [busy, setBusy] = useState(false); const [message, setMessage] = useState("");
  useEffect(() => { const code = new URLSearchParams(window.location.search).get("code"); if (!code) return; void (async () => { const { error } = await createSupabaseBrowserClient().auth.exchangeCodeForSession(code); if (error) setMessage("This recovery link is invalid or expired."); else { setRecovery(true); window.history.replaceState({}, "", "/portal/reset-password"); } })(); }, []);
  return <section className="bg-muted px-4 py-16"><Card className="mx-auto max-w-md"><CardHeader><CardTitle>{recovery ? "Choose a New Password" : "Reset Password"}</CardTitle></CardHeader><CardContent><form className="space-y-4" onSubmit={async (event) => {
    event.preventDefault(); setMessage(""); if (recovery && (password.length < 12 || password !== confirm)) { setMessage(password.length < 12 ? "Use at least 12 characters." : "Passwords do not match."); return; } setBusy(true);
    try { const client = createSupabaseBrowserClient(); const { error } = recovery ? await client.auth.updateUser({ password }) : await client.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/portal/reset-password` }); if (error) throw error; setMessage(recovery ? "Password updated. You can sign in." : "If the address has an account, a reset message will arrive shortly."); }
    catch { setMessage("Password recovery failed. Try again later."); } finally { setBusy(false); }
  }}>{recovery ? <><div><Label htmlFor="password">New password</Label><Input id="password" type="password" minLength={12} value={password} onChange={(event) => setPassword(event.target.value)} required /></div><div><Label htmlFor="confirm">Confirm password</Label><Input id="confirm" type="password" minLength={12} value={confirm} onChange={(event) => setConfirm(event.target.value)} required /></div></> : <div><Label htmlFor="email">Email</Label><Input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></div>}<Button type="submit" disabled={busy}>{busy ? "Please wait…" : recovery ? "Update Password" : "Send Reset Email"}</Button>{message ? <p role="status" aria-live="polite" className="text-sm text-slate-600">{message}</p> : null}<p><Link className="text-sm text-primary underline" href="/portal/login">Return to sign in</Link></p></form></CardContent></Card></section>;
}
