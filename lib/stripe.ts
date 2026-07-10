import Stripe from "stripe";
import { getServerEnv } from "@/lib/env";

let stripe: Stripe | undefined;

export function getStripe() {
  const key = getServerEnv().STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not configured");
  stripe ??= new Stripe(key, { appInfo: { name: "Senzai Digital Invitations Spoke" } });
  return stripe;
}
