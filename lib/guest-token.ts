import { createHash, timingSafeEqual } from "node:crypto";

export function hashGuestToken(token: string) {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function tokenMatches(token: string, expectedHash: string | null) {
  if (!expectedHash) return false;
  const actual = Buffer.from(hashGuestToken(token), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
