"use client";

import { useEffect } from "react";
import { captureAttribution } from "@/lib/attribution";

/**
 * Fire-once first-touch attribution capture. Mounted globally in the root
 * layout so every entry path records its acquisition source before checkout.
 */
export function AttributionCapture() {
  useEffect(() => {
    captureAttribution();
  }, []);
  return null;
}
