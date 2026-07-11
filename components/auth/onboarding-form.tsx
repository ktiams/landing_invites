"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { completeOnboarding, type OnboardingState } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import type { Dictionary } from "@/lib/i18n";

export function OnboardingForm({ dict }: { dict: Dictionary["auth"] }) {
  const [state, formAction, pending] = useActionState<OnboardingState, FormData>(
    completeOnboarding,
    { error: null },
  );

  return (
    <div className="space-y-5">
      <div className="text-center">
        <h1 className="font-serif text-3xl text-ink">{dict.onboarding.title}</h1>
        <p className="mt-2 text-sm text-muted">{dict.onboarding.subtitle}</p>
      </div>

      <form action={formAction} className="space-y-4">
        <div>
          <Label htmlFor="displayName">{dict.onboarding.nameLabel}</Label>
          <Input
            id="displayName"
            name="displayName"
            placeholder={dict.onboarding.namePlaceholder}
            minLength={2}
            maxLength={80}
            autoFocus
            required
          />
        </div>

        {state.error && (
          <p role="alert" className="rounded-lg bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
            {dict.errors.generic}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />}
          {dict.onboarding.submit}
        </Button>
      </form>
    </div>
  );
}
