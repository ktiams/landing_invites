"use client";

import { useState, useTransition } from "react";
import { Loader2, Save } from "lucide-react";
import { updateSettings } from "@/app/actions/settings";
import { Button } from "@/components/ui/button";
import { Input, Label, fieldBase } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { Dictionary } from "@/lib/i18n";

type SettingsDict = Dictionary["settings"];

export function SettingsForm({
  dict,
  initial,
}: {
  dict: SettingsDict;
  initial: { displayName: string; locale: "es" | "en"; hostName: string; isOwner: boolean };
}) {
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function submit(formData: FormData) {
    setSaved(false);
    setError(null);
    startTransition(async () => {
      const result = await updateSettings(formData);
      if (!result.ok) setError(dict.errors.generic);
      else {
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
      }
    });
  }

  return (
    <div className="max-w-xl">
      <h1 className="font-serif text-3xl text-ink">{dict.title}</h1>

      <form action={submit} className="mt-8 space-y-8">
        <section className="rounded-2xl border border-line/80 bg-surface p-6 shadow-[var(--shadow-soft)]">
          <h2 className="font-serif text-lg text-ink">{dict.profile.title}</h2>
          <div className="mt-4 space-y-4">
            <div>
              <Label htmlFor="settings-name">{dict.profile.name}</Label>
              <Input
                id="settings-name"
                name="displayName"
                defaultValue={initial.displayName}
                minLength={2}
                maxLength={80}
                required
              />
            </div>
            <div>
              <Label htmlFor="settings-locale">{dict.profile.locale}</Label>
              <select
                id="settings-locale"
                name="locale"
                defaultValue={initial.locale}
                className={cn(fieldBase, "h-11 appearance-none")}
              >
                <option value="es">Español</option>
                <option value="en">English</option>
              </select>
            </div>
          </div>
        </section>

        {initial.isOwner && (
          <section className="rounded-2xl border border-line/80 bg-surface p-6 shadow-[var(--shadow-soft)]">
            <h2 className="font-serif text-lg text-ink">{dict.host.title}</h2>
            <div className="mt-4">
              <Label htmlFor="settings-host">{dict.host.name}</Label>
              <Input
                id="settings-host"
                name="hostName"
                defaultValue={initial.hostName}
                maxLength={120}
              />
              <p className="mt-1.5 text-xs text-muted">{dict.host.hint}</p>
            </div>
          </section>
        )}

        {error && (
          <p role="alert" className="rounded-lg bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
            {error}
          </p>
        )}

        <Button type="submit" size="lg" disabled={isPending}>
          {isPending ? <Loader2 className="animate-spin" /> : <Save />}
          {saved ? dict.profile.saved : dict.profile.save}
        </Button>
      </form>
    </div>
  );
}
