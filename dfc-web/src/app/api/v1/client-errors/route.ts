import { NextRequest } from "next/server";
import { corsOptions, jsonOk } from "@/lib/cors";
import { checkRateLimit, getClientIp, rateLimitedResponse } from "@/lib/rate-limit";
import { appendFile, mkdir } from "fs/promises";
import path from "path";

export async function OPTIONS() {
  return corsOptions();
}

/** Receives crash/error reports from the Flutter app and appends them to logs/client-errors.log */
export async function POST(req: NextRequest) {
  const rl = checkRateLimit(`client-errors:${getClientIp(req)}`, 20, 10 * 60_000);
  if (!rl.allowed) return rateLimitedResponse(rl.retryAfterSec);

  try {
    const body = await req.json();
    const dir = path.join(process.cwd(), "logs");
    await mkdir(dir, { recursive: true });
    const line = JSON.stringify({
      at: new Date().toISOString(),
      message: String(body.message || "").slice(0, 600),
      stack: String(body.stack || "").slice(0, 2500),
      ua: req.headers.get("user-agent") || "",
    });
    await appendFile(path.join(dir, "client-errors.log"), line + "\n");
  } catch {
    // never fail the client
  }
  return jsonOk({ ok: true });
}
