"use client";

import { useRef, useState, useTransition } from "react";
import { Loader2, Plus, Receipt, Trash2 } from "lucide-react";
import { addCostItem, removeCostItem } from "@/app/actions/costs";
import { Button } from "@/components/ui/button";
import { Input, Label, fieldBase } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { COST_CATEGORIES, type CostCategory } from "@/lib/costs";
import { cn, formatPrice } from "@/lib/utils";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";

type CostsDict = Dictionary["costs"];

export interface CostItemRow {
  id: string;
  category: string;
  label: string;
  amount_cents: number;
}

const CATEGORY_BADGE: Record<string, "sage" | "gold" | "blush" | "lavender" | "outline"> = {
  venue: "sage",
  food: "gold",
  drinks: "gold",
  decor: "blush",
  music: "lavender",
  photo: "lavender",
  invitations: "sage",
  other: "outline",
};

export function CostManager({
  dict,
  locale,
  eventId,
  items,
  headcount,
  checkins,
}: {
  dict: CostsDict;
  locale: Locale;
  eventId: string;
  items: CostItemRow[];
  headcount: number;
  checkins: number;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const totalCents = items.reduce((sum, item) => sum + item.amount_cents, 0);
  const perConfirmed = headcount > 0 ? Math.round(totalCents / headcount) : null;
  const perAttendee = checkins > 0 ? Math.round(totalCents / checkins) : null;

  const categoryLabel = (key: string) =>
    dict.categories[key as CostCategory] ?? dict.categories.other;

  function submitAdd(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await addCostItem(formData);
      if (!result.ok) setError(dict.errors.generic);
      else formRef.current?.reset();
    });
  }

  function onRemove(itemId: string) {
    if (confirmingId !== itemId) {
      setConfirmingId(itemId);
      setTimeout(() => setConfirmingId((c) => (c === itemId ? null : c)), 2500);
      return;
    }
    setConfirmingId(null);
    startTransition(async () => {
      await removeCostItem(eventId, itemId);
    });
  }

  return (
    <div>
      <h1 className="font-serif text-2xl text-ink">{dict.title}</h1>
      <p className="mt-1 text-sm text-muted">{dict.subtitle}</p>

      {/* Totals */}
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-gold-200 bg-gold-50/60 px-5 py-4 shadow-[var(--shadow-soft)]">
          <p className="font-serif text-3xl text-gold-800">{formatPrice(totalCents, { locale })}</p>
          <p className="mt-0.5 text-2xs uppercase tracking-wider text-gold-700">{dict.totals.total}</p>
        </div>
        <div className="rounded-2xl border border-line/80 bg-surface px-5 py-4 shadow-[var(--shadow-soft)]">
          <p className="font-serif text-3xl text-ink">
            {perConfirmed != null ? formatPrice(perConfirmed, { locale }) : dict.totals.noData}
          </p>
          <p className="mt-0.5 text-2xs uppercase tracking-wider text-muted">{dict.totals.perConfirmed}</p>
          <p className="mt-1.5 text-2xs leading-snug text-muted/80">{dict.totals.perConfirmedHint}</p>
        </div>
        <div className="rounded-2xl border border-line/80 bg-surface px-5 py-4 shadow-[var(--shadow-soft)]">
          <p className="font-serif text-3xl text-ink">
            {perAttendee != null ? formatPrice(perAttendee, { locale }) : dict.totals.noData}
          </p>
          <p className="mt-0.5 text-2xs uppercase tracking-wider text-muted">{dict.totals.perAttendee}</p>
          <p className="mt-1.5 text-2xs leading-snug text-muted/80">{dict.totals.perAttendeeHint}</p>
        </div>
      </div>

      {/* Add item */}
      <form
        ref={formRef}
        action={submitAdd}
        className="mt-6 grid items-end gap-3 rounded-2xl border border-line/80 bg-surface p-5 shadow-[var(--shadow-soft)] sm:grid-cols-[1fr_1.6fr_auto_auto]"
      >
        <input type="hidden" name="eventId" value={eventId} />
        <div>
          <Label htmlFor="cost-category">{dict.form.category}</Label>
          <select id="cost-category" name="category" className={cn(fieldBase, "h-11 appearance-none")}>
            {COST_CATEGORIES.map((key) => (
              <option key={key} value={key}>
                {dict.categories[key]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="cost-label">{dict.form.label}</Label>
          <Input
            id="cost-label"
            name="label"
            placeholder={dict.form.labelPlaceholder}
            minLength={2}
            maxLength={160}
            required
          />
        </div>
        <div>
          <Label htmlFor="cost-amount">{dict.form.amount}</Label>
          <Input
            id="cost-amount"
            name="amount"
            type="text"
            inputMode="decimal"
            pattern="^\d{1,7}([.,]\d{1,2})?$"
            placeholder="0.00"
            className="w-32"
            required
          />
        </div>
        <Button type="submit" disabled={isPending} className="h-11">
          {isPending ? <Loader2 className="animate-spin" /> : <Plus />}
          {isPending ? dict.form.adding : dict.form.submit}
        </Button>
      </form>
      {error && (
        <p role="alert" className="mt-2 rounded-lg bg-danger-soft px-3.5 py-2 text-sm text-danger">
          {error}
        </p>
      )}

      {/* Items table */}
      {!items.length ? (
        <div className="mt-10 flex flex-col items-center rounded-[2rem] border border-dashed border-sage-300 bg-sage-50/40 px-6 py-16 text-center">
          <span className="inline-flex size-14 items-center justify-center rounded-full bg-sage-100 text-sage-600">
            <Receipt className="size-7" />
          </span>
          <p className="mt-5 max-w-sm text-muted">{dict.empty}</p>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-line/80 bg-surface shadow-[var(--shadow-soft)]">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead>
              <tr className="border-b border-line/70 text-2xs uppercase tracking-widest text-muted">
                <th className="px-5 py-3.5 font-semibold">{dict.table.category}</th>
                <th className="px-5 py-3.5 font-semibold">{dict.table.label}</th>
                <th className="px-5 py-3.5 text-right font-semibold">{dict.table.amount}</th>
                <th className="px-5 py-3.5" />
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-b border-line/50 last:border-0">
                  <td className="px-5 py-3.5">
                    <Badge variant={CATEGORY_BADGE[item.category] ?? "outline"}>
                      {categoryLabel(item.category)}
                    </Badge>
                  </td>
                  <td className="px-5 py-3.5 font-medium text-ink">{item.label}</td>
                  <td className="px-5 py-3.5 text-right font-medium text-ink">
                    {formatPrice(item.amount_cents, { locale })}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => onRemove(item.id)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1.5 text-xs font-medium transition-colors",
                        confirmingId === item.id
                          ? "bg-danger text-cream"
                          : "text-muted hover:bg-danger-soft hover:text-danger",
                      )}
                    >
                      <Trash2 className="size-3.5" />
                      {confirmingId === item.id ? dict.removeConfirm : dict.remove}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
