import { NextRequest } from "next/server";
import path from "path";
import { mkdir, writeFile } from "fs/promises";
import { getAdminSession } from "@/lib/auth";
import { corsOptions, jsonError, jsonOk } from "@/lib/cors";

export async function OPTIONS() {
  return corsOptions();
}

/** Verifies real binary magic bytes so spoofed HTML/SVG/scripts cannot be uploaded. */
function detectSafeImageExt(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return ".jpg";
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return ".png";
  }
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return ".webp";
  }
  // AVIF: ....ftypavif / ....ftypavis
  if (
    buf.subarray(4, 8).toString("ascii") === "ftyp" &&
    buf.subarray(8, 12).toString("ascii").startsWith("avi")
  ) {
    return ".avif";
  }
  return null;
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return jsonError("Unauthorized", 401);

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return jsonError("Image file is required", 400);
    }

    const allowedMime = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp", "image/avif"]);
    if (!allowedMime.has(file.type.toLowerCase())) {
      return jsonError("Only JPG, PNG, WebP, or AVIF images are allowed", 400);
    }

    if (file.size > 5 * 1024 * 1024) {
      return jsonError("Image must be smaller than 5MB", 400);
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const verifiedExt = detectSafeImageExt(buffer);
    if (!verifiedExt) {
      return jsonError("Invalid or corrupted image file signature", 400);
    }

    const safeName = `dfc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}${verifiedExt}`;
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadsDir, { recursive: true });
    await writeFile(path.join(uploadsDir, safeName), buffer);

    return jsonOk({ url: `/uploads/${safeName}` }, 201);
  } catch (err) {
    console.error("POST /api/v1/admin/upload failed:", err);
    return jsonError("Failed to upload image", 500);
  }
}
