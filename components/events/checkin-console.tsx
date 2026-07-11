"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, CameraOff, Check, RotateCcw, Search, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";

type CheckinDict = Dictionary["checkin"];

export interface CheckinGuest {
  id: string;
  fullName: string;
  rsvpStatus: "pending" | "attending" | "declined";
  checkedInAt: string | null;
  companions: Array<{ id: string; fullName: string; checkedInAt: string | null }>;
}

/** Minimal typing for the native BarcodeDetector (not yet in TS lib). */
interface BarcodeDetectorLike {
  detect(source: CanvasImageSource): Promise<Array<{ rawValue: string }>>;
}
declare global {
  interface Window {
    BarcodeDetector?: new (options?: { formats: string[] }) => BarcodeDetectorLike;
  }
}

type Feedback = { tone: "success" | "warning" | "error"; text: string } | null;

export function CheckinConsole({
  dict,
  locale,
  eventId,
  guests,
}: {
  dict: CheckinDict;
  locale: Locale;
  eventId: string;
  guests: CheckinGuest[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [scanning, setScanning] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanLoopRef = useRef<number | null>(null);
  const lastTokenRef = useRef<{ token: string; at: number } | null>(null);

  const expected =
    guests.filter((g) => g.rsvpStatus === "attending").length +
    guests.flatMap((g) => (g.rsvpStatus === "attending" ? g.companions : [])).length;
  const checkedIn =
    guests.filter((g) => g.checkedInAt).length +
    guests.flatMap((g) => g.companions).filter((c) => c.checkedInAt).length;

  const timeFmt = new Intl.DateTimeFormat(locale === "es" ? "es-MX" : "en-US", {
    timeStyle: "short",
  });

  const callApi = useCallback(
    async (body: Record<string, unknown>, successName?: string) => {
      setBusy(true);
      setFeedback(null);
      try {
        const res = await fetch(`/api/events/${eventId}/check-in`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = (await res.json().catch(() => ({}))) as {
          status?: string;
          error?: string;
        };
        if (res.ok && data.status === "checked_in") {
          setFeedback({ tone: "success", text: `✓ ${successName ?? ""} ${dict.feedback.success}` });
        } else if (res.ok && data.status === "reverted") {
          setFeedback({ tone: "warning", text: dict.feedback.reverted });
        } else if (res.status === 409) {
          setFeedback({ tone: "warning", text: `${successName ?? ""} ${dict.feedback.already}` });
        } else if (res.status === 404) {
          setFeedback({ tone: "error", text: dict.feedback.notFound });
        } else {
          setFeedback({ tone: "error", text: dict.feedback.error });
        }
        router.refresh();
      } catch {
        setFeedback({ tone: "error", text: dict.feedback.error });
      } finally {
        setBusy(false);
      }
    },
    [eventId, dict, router],
  );

  const stopScanner = useCallback(() => {
    if (scanLoopRef.current) cancelAnimationFrame(scanLoopRef.current);
    scanLoopRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setScanning(false);
  }, []);

  useEffect(() => stopScanner, [stopScanner]);

  async function startScanner() {
    if (!window.BarcodeDetector) {
      setFeedback({ tone: "error", text: dict.scanner.unsupported });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setScanning(true);
      // Wait a tick for the <video> to mount.
      requestAnimationFrame(async () => {
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();
        const detector = new window.BarcodeDetector!({ formats: ["qr_code"] });
        const loop = async () => {
          if (!streamRef.current || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            const raw = codes[0]?.rawValue;
            if (raw) {
              // Pass URLs end in /check-in/<token>; accept bare tokens too.
              const token = raw.includes("/check-in/")
                ? raw.split("/check-in/")[1]?.split(/[?#]/)[0]
                : raw;
              const now = Date.now();
              if (
                token &&
                token.length >= 24 &&
                (!lastTokenRef.current ||
                  lastTokenRef.current.token !== token ||
                  now - lastTokenRef.current.at > 4000)
              ) {
                lastTokenRef.current = { token, at: now };
                void callApi({ token, method: "qr" });
              }
            }
          } catch {
            // Detection errors are transient; keep looping.
          }
          scanLoopRef.current = requestAnimationFrame(loop);
        };
        scanLoopRef.current = requestAnimationFrame(loop);
      });
    } catch {
      setFeedback({ tone: "error", text: dict.scanner.cameraError });
      stopScanner();
    }
  }

  const filtered = guests.filter(
    (g) =>
      !query ||
      g.fullName.toLowerCase().includes(query.toLowerCase()) ||
      g.companions.some((c) => c.fullName.toLowerCase().includes(query.toLowerCase())),
  );

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl text-ink">{dict.title}</h1>
          <p className="mt-1 text-sm text-muted">{dict.subtitle}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="rounded-2xl border border-sage-200 bg-sage-50 px-4 py-2.5 text-center">
            <p className="font-serif text-xl leading-none text-sage-700">
              {checkedIn}
              <span className="text-sm text-muted"> / {expected}</span>
            </p>
            <p className="mt-1 text-2xs uppercase tracking-wider text-muted">
              {dict.stats.checkedIn}
            </p>
          </div>
          <Button
            variant={scanning ? "cream" : "secondary"}
            onClick={scanning ? stopScanner : startScanner}
          >
            {scanning ? <CameraOff /> : <Camera />}
            {scanning ? dict.scanner.stop : dict.scanner.start}
          </Button>
        </div>
      </div>

      {scanning && (
        <div className="mt-5 overflow-hidden rounded-2xl border border-line/80 bg-ink shadow-[var(--shadow-card)]">
          <video ref={videoRef} className="mx-auto max-h-80 w-full object-contain" playsInline muted />
          <p className="bg-ink py-2.5 text-center text-xs text-cream/80">{dict.scanner.scanning}</p>
        </div>
      )}

      {feedback && (
        <p
          role="status"
          className={cn(
            "mt-4 rounded-xl px-4 py-3 text-sm font-medium",
            feedback.tone === "success" && "bg-sage-100 text-sage-800",
            feedback.tone === "warning" && "bg-gold-100 text-gold-800",
            feedback.tone === "error" && "bg-danger-soft text-danger",
          )}
        >
          {feedback.text}
        </p>
      )}

      {/* Manual search */}
      <div className="relative mt-6">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={dict.search}
          className="pl-10"
        />
      </div>

      <ul className="mt-4 space-y-2.5">
        {filtered.map((guest) => (
          <li
            key={guest.id}
            className="rounded-2xl border border-line/80 bg-surface p-4 shadow-[var(--shadow-soft)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-medium text-ink">{guest.fullName}</p>
                {guest.rsvpStatus !== "attending" && (
                  <p className="text-xs text-muted">{dict.guestRow.notAttending}</p>
                )}
                {guest.checkedInAt && (
                  <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-sage-700">
                    <UserCheck className="size-3.5" />
                    {dict.guestRow.checkedInAt} {timeFmt.format(new Date(guest.checkedInAt))}
                  </p>
                )}
              </div>
              <CheckinAction
                dict={dict}
                busy={busy}
                checkedIn={Boolean(guest.checkedInAt)}
                onCheckIn={() => callApi({ guestId: guest.id, method: "manual" }, guest.fullName)}
                onUndo={() => callApi({ guestId: guest.id, undo: true }, guest.fullName)}
              />
            </div>

            {guest.companions.length > 0 && (
              <ul className="mt-3 space-y-1.5 border-t border-line/50 pt-3">
                {guest.companions.map((companion) => (
                  <li key={companion.id} className="flex items-center justify-between gap-3 pl-4">
                    <div>
                      <p className="text-sm text-ink-soft">{companion.fullName}</p>
                      {companion.checkedInAt && (
                        <p className="inline-flex items-center gap-1 text-xs font-medium text-sage-700">
                          <UserCheck className="size-3" />
                          {dict.guestRow.checkedInAt} {timeFmt.format(new Date(companion.checkedInAt))}
                        </p>
                      )}
                    </div>
                    <CheckinAction
                      dict={dict}
                      busy={busy}
                      small
                      checkedIn={Boolean(companion.checkedInAt)}
                      onCheckIn={() =>
                        callApi({ companionId: companion.id, method: "manual" }, companion.fullName)
                      }
                      onUndo={() => callApi({ companionId: companion.id, undo: true }, companion.fullName)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function CheckinAction({
  dict,
  busy,
  checkedIn,
  small,
  onCheckIn,
  onUndo,
}: {
  dict: CheckinDict;
  busy: boolean;
  checkedIn: boolean;
  small?: boolean;
  onCheckIn: () => void;
  onUndo: () => void;
}) {
  return checkedIn ? (
    <button
      type="button"
      disabled={busy}
      onClick={onUndo}
      className="inline-flex items-center gap-1.5 rounded-pill px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-gold-100 hover:text-gold-800 disabled:opacity-50"
    >
      <RotateCcw className="size-3.5" />
      {dict.guestRow.undo}
    </button>
  ) : (
    <Button size={small ? "sm" : "md"} variant="secondary" disabled={busy} onClick={onCheckIn}>
      <Check />
      {dict.guestRow.checkIn}
    </Button>
  );
}
