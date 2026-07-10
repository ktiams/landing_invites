import { createHash, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { hashGuestToken } from "@/lib/guest-token";
import { apiError } from "@/lib/http";
import { createAdminClient } from "@/lib/supabase/admin";

const schema = z.object({
  guestToken: z.string().min(24).max(300),
  filename: z.string().trim().min(1).max(255),
  mimeType: z.enum(["image/jpeg", "image/png", "image/heic", "image/webp"]),
  sizeBytes: z.number().int().positive().max(20 * 1024 * 1024),
  termsVersion: z.string().min(1).max(50),
});

const extensions: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/heic": "heic", "image/webp": "webp",
};

export async function POST(request: Request, context: { params: Promise<{ eventId: string }> }) {
  try {
    const { eventId } = await context.params;
    const id = z.uuid().parse(eventId);
    const input = schema.parse(await request.json());
    const admin = createAdminClient();
    const { data: event } = await admin.from("events").select("id,host_id,status,package_id,packages!inner(code)").eq("id", id).eq("status", "published").single();
    const joinedPackage = event?.packages as unknown as { code?: string } | { code?: string }[] | null | undefined;
    const packageCode = Array.isArray(joinedPackage) ? joinedPackage[0]?.code : joinedPackage?.code;
    if (!event || packageCode !== "luxe") return NextResponse.json({ error: "photo_dump_not_available" }, { status: 404 });

    const { data: guest } = await admin.from("guests").select("id").eq("event_id", id).eq("invitation_token_hash", hashGuestToken(input.guestToken)).single();
    if (!guest) return NextResponse.json({ error: "invalid_guest_token" }, { status: 401 });

    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    await admin.from("photo_upload_terms_acceptances").insert({
      event_id: id,
      guest_id: guest.id,
      terms_version: input.termsVersion,
      ip_hash: createHash("sha256").update(ip).digest("hex"),
      user_agent: request.headers.get("user-agent"),
    });

    const photoId = randomUUID();
    const storagePath = `${event.host_id}/${id}/${guest.id}/${photoId}.${extensions[input.mimeType]}`;
    const { data: signed, error: signedError } = await admin.storage.from("event-photos").createSignedUploadUrl(storagePath);
    if (signedError) throw signedError;
    const { error: photoError } = await admin.from("event_photos").insert({
      id: photoId,
      event_id: id,
      guest_id: guest.id,
      storage_path: storagePath,
      original_filename: input.filename,
      mime_type: input.mimeType,
      size_bytes: input.sizeBytes,
      status: "pending",
    });
    if (photoError) throw photoError;
    return NextResponse.json({ photoId, path: signed.path, token: signed.token, status: "pending" }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
