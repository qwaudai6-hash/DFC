import { ADMIN_COOKIE_NAME } from "@/lib/auth";
import { corsOptions, jsonOk } from "@/lib/cors";

export async function OPTIONS() {
  return corsOptions();
}

export async function POST() {
  const res = jsonOk({ ok: true });
  res.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
