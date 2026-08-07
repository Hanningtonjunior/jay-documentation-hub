"use client";

import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  async function handleReset() {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/admin/login` });
    setMessage(error ? error.message : "Password reset email sent. Check your inbox.");
  }

  return <section className="bg-muted px-4 py-16"><Card className="mx-auto max-w-md"><CardHeader><CardTitle>Reset Password</CardTitle></CardHeader><CardContent className="space-y-4"><div><Label>Email</Label><Input className="mt-1" type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></div><Button onClick={handleReset}>Send Reset Email</Button>{message && <p className="text-sm text-slate-600">{message}</p>}</CardContent></Card></section>;
}
