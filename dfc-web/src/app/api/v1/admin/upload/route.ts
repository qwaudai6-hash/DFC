import { NextRequest } from "next/server";
import path from "path";
import { mkdir, writeFile } from "fs/promises";
import { getAdminSession } from "@/lib/auth";
import { corsOptions, jsonError, jsonOk } from "@/lib/cors";

export async function OPTIONS() {
  return corsOptions();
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
    const rawExt = (path.extname(file.name) || ".jpg").toLowerCase();
    const safeExts = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);
    const ext = safeExts.has(rawExt) ? rawExt : ".jpg";
    const safeName = `dfc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}${ext}`;
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadsDir, { recursive: true });
    await writeFile(path.join(uploadsDir, safeName), buffer);

    return jsonOk({ url: `/uploads/${safeName}` }, 201);
  } catch (err) {
    console.error("POST /api/v1/admin/upload failed:", err);
    return jsonError("Failed to upload image", 500);
  }
}
