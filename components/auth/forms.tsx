"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Mail, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { safeInternalPath } from "@/lib/navigation";
import type { Dictionary } from "@/lib/i18n";

type AuthDict = Dictionary["auth"];

function mapAuthError(message: string, errors: AuthDict["errors"]): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return errors.invalidCredentials;
  if (m.includes("already registered") || m.includes("already exists")) return errors.emailTaken;
  if (m.includes("password") && (m.includes("at least") || m.includes("weak"))) return errors.weakPassword;
  if (m.includes("rate limit") || m.includes("too many")) return errors.rateLimited;
  return errors.generic;
}

function Notice({ tone, children }: { tone: "error" | "success"; children: React.ReactNode }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-lg px-3.5 py-2.5 text-sm",
        tone === "error" ? "bg-danger-soft text-danger" : "bg-sage-100 text-sage-800",
      )}
    >
      {children}
    </p>
  );
}

export function GoogleButton({ dict, next = "/dashboard" }: { dict: AuthDict; next?: string }) {
  const [loading, setLoading] = useState(false);

  async function signInWithGoogle() {
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    // Redirects away on success; only reset if it didn't.
    setLoading(false);
  }

  return (
    <Button variant="cream" size="lg" className="w-full" onClick={signInWithGoogle} disabled={loading}>
      {loading ? (
        <Loader2 className="animate-spin" />
      ) : (
        <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z" />
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
          <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z" />
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A11 11 0 0 0 2.18 7.06L5.84 9.9c.87-2.6 3.3-4.52 6.16-4.52Z" />
        </svg>
      )}
      {dict.google}
    </Button>
  );
}

export function Divider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 text-xs uppercase tracking-widest text-muted">
      <span className="h-px flex-1 bg-line" />
      {label}
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

export function LoginForm({ dict }: { dict: AuthDict }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "/dashboard";
  const callbackError = searchParams.get("error") === "auth_callback";
  const configurationError = searchParams.get("error") === "configuration";

  const [mode, setMode] = useState<"password" | "magic">("password");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [magicSent, setMagicSent] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const supabase = createClient();

    if (mode === "magic") {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
      });
      setLoading(false);
      if (error) setError(mapAuthError(error.message, dict.errors));
      else setMagicSent(true);
      return;
    }

    const password = String(form.get("password") ?? "");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setLoading(false);
      setError(mapAuthError(error.message, dict.errors));
      return;
    }
    router.push(safeInternalPath(next) as "/dashboard");
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="text-center">
        <h1 className="font-serif text-3xl text-ink">{dict.login.title}</h1>
        <p className="mt-2 text-sm text-muted">{dict.login.subtitle}</p>
      </div>

      {callbackError && <Notice tone="error">{dict.login.callbackError}</Notice>}
      {configurationError && <Notice tone="error">{dict.errors.generic}</Notice>}

      <GoogleButton dict={dict} next={next} />
      <Divider label={dict.divider} />

      {/* Password / magic-link mode toggle */}
      <div className="grid grid-cols-2 gap-1 rounded-pill border border-line bg-sand/50 p-1">
        {(["password", "magic"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m);
              setError(null);
              setMagicSent(false);
            }}
            aria-pressed={mode === m}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-pill py-2 text-sm font-medium transition-colors",
              mode === m ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink",
            )}
          >
            {m === "magic" ? <Sparkles className="size-4" /> : <Mail className="size-4" />}
            {m === "password" ? dict.login.passwordTab : dict.login.magicTab}
          </button>
        ))}
      </div>

      {magicSent ? (
        <Notice tone="success">{dict.login.magicSent}</Notice>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <Label htmlFor="email">{dict.fields.email}</Label>
            <Input id="email" name="email" type="email" autoComplete="email" required />
          </div>

          {mode === "password" ? (
            <div>
              <div className="flex items-baseline justify-between">
                <Label htmlFor="password">{dict.fields.password}</Label>
                <Link href="/forgot-password" className="text-xs text-gold-600 hover:underline">
                  {dict.login.forgot}
                </Link>
              </div>
              <Input id="password" name="password" type="password" autoComplete="current-password" required />
            </div>
          ) : (
            <p className="text-sm text-muted">{dict.login.magicHint}</p>
          )}

          {error && <Notice tone="error">{error}</Notice>}

          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            {loading && <Loader2 className="animate-spin" />}
            {mode === "password" ? dict.login.submit : dict.login.magicSubmit}
          </Button>
        </form>
      )}

      <p className="text-center text-sm text-muted">
        {dict.login.noAccount}{" "}
        <Link href="/signup" className="font-medium text-gold-600 hover:underline">
          {dict.login.signupLink}
        </Link>
      </p>
    </div>
  );
}

export function SignupForm({ dict }: { dict: AuthDict }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmSent, setConfirmSent] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");

    if (password.length < 8) {
      setLoading(false);
      setError(dict.errors.weakPassword);
      return;
    }

    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setLoading(false);
    if (error) {
      setError(mapAuthError(error.message, dict.errors));
      return;
    }
    // With email confirmation enabled, no session is returned yet.
    if (data.user && !data.session) setConfirmSent(true);
    else router.push("/auth/callback?next=/dashboard");
  }

  return (
    <div className="space-y-5">
      <div className="text-center">
        <h1 className="font-serif text-3xl text-ink">{dict.signup.title}</h1>
        <p className="mt-2 text-sm text-muted">{dict.signup.subtitle}</p>
      </div>

      <GoogleButton dict={dict} />
      <Divider label={dict.divider} />

      {confirmSent ? (
        <Notice tone="success">{dict.signup.confirmSent}</Notice>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <Label htmlFor="email">{dict.fields.email}</Label>
            <Input id="email" name="email" type="email" autoComplete="email" required />
          </div>
          <div>
            <Label htmlFor="password">{dict.fields.password}</Label>
            <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
          </div>

          {error && <Notice tone="error">{error}</Notice>}

          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            {loading && <Loader2 className="animate-spin" />}
            {dict.signup.submit}
          </Button>
          <p className="text-center text-xs leading-relaxed text-muted">{dict.signup.terms}</p>
        </form>
      )}

      <p className="text-center text-sm text-muted">
        {dict.signup.hasAccount}{" "}
        <Link href="/login" className="font-medium text-gold-600 hover:underline">
          {dict.signup.loginLink}
        </Link>
      </p>
    </div>
  );
}

export function ForgotPasswordForm({ dict }: { dict: AuthDict }) {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    const supabase = createClient();
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?type=recovery`,
    });
    // Always show the same message to avoid account enumeration.
    setLoading(false);
    setSent(true);
  }

  return (
    <div className="space-y-5">
      <div className="text-center">
        <h1 className="font-serif text-3xl text-ink">{dict.forgot.title}</h1>
        <p className="mt-2 text-sm text-muted">{dict.forgot.subtitle}</p>
      </div>

      {sent ? (
        <Notice tone="success">{dict.forgot.sent}</Notice>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <Label htmlFor="email">{dict.fields.email}</Label>
            <Input id="email" name="email" type="email" autoComplete="email" required />
          </div>
          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            {loading && <Loader2 className="animate-spin" />}
            {dict.forgot.submit}
          </Button>
        </form>
      )}

      <p className="text-center text-sm">
        <Link href="/login" className="font-medium text-gold-600 hover:underline">
          {dict.forgot.back}
        </Link>
      </p>
    </div>
  );
}

export function ResetPasswordForm({ dict }: { dict: AuthDict }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const password = String(new FormData(e.currentTarget).get("password") ?? "");
    if (password.length < 8) {
      setError(dict.errors.weakPassword);
      return;
    }
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      setError(mapAuthError(error.message, dict.errors));
      return;
    }
    setDone(true);
    setTimeout(() => {
      router.push("/dashboard");
      router.refresh();
    }, 1200);
  }

  return (
    <div className="space-y-5">
      <div className="text-center">
        <h1 className="font-serif text-3xl text-ink">{dict.reset.title}</h1>
        <p className="mt-2 text-sm text-muted">{dict.reset.subtitle}</p>
      </div>

      {done ? (
        <Notice tone="success">{dict.reset.done}</Notice>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <Label htmlFor="password">{dict.fields.passwordNew}</Label>
            <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
          </div>
          {error && <Notice tone="error">{error}</Notice>}
          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            {loading && <Loader2 className="animate-spin" />}
            {dict.reset.submit}
          </Button>
        </form>
      )}
    </div>
  );
}
