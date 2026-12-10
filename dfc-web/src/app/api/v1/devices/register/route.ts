import { NextRequest } from "next/server";
import { appendFile, mkdir } from "fs/promises";
import path from "path";
import { corsOptions, jsonError, jsonOk } from "@/lib/cors";
import { checkRateLimit, getClientIp, rateLimitedResponse } from "@/lib/rate-limit";

export async function OPTIONS() {
  return corsOptions();
}

/**
 * Registers mobile device FCM push tokens (Customer or Rider) for background push alerts.
 * Ready to forward into Firebase Admin SDK (`messaging().send(...)`) when FCM credentials are configured.
 */
export async function POST(req: NextRequest) {
  const rl = checkRateLimit(`devices-reg:${getClientIp(req)}`, 20, 10 * 60_000);
  if (!rl.allowed) return rateLimitedResponse(rl.retryAfterSec);

  try {
    const body = await req.json();
    const token = String(body.token || "").trim();
    const role = String(body.role || "CUSTOMER").toUpperCase();
    const platform = String(body.platform || "android").toLowerCase();
    if (!token || token.length < 10) {
      return jsonError("Valid device push token is required", 400);
    }

    const dir = path.join(process.cwd(), "logs");
    await mkdir(dir, { recursive: true });
    await appendFile(
      path.join(dir, "device-tokens.jsonl"),
      JSON.stringify({
        at: new Date().toISOString(),
        token,
        role,
        platform,
        phone: body.phone ? String(body.phone) : null,
        branchId: body.branchId ? String(body.branchId) : null,
      }) + "\n"
    );

    return jsonOk({ registered: true, role, platform });
  } catch (err) {
    console.error("POST /api/v1/devices/register failed:", err);
    return jsonError("Failed to register device token", 500);
  }
}
