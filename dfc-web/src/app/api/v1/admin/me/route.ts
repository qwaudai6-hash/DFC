import { NextRequest } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { corsOptions, jsonError, jsonOk } from "@/lib/cors";

export async function OPTIONS() {
  return corsOptions();
}

export async function GET(req: NextRequest) {
  const session = await getAdminSession(req);
  if (!session) return jsonError("Unauthorized", 401);
  return jsonOk({
    admin: {
      id: session.id,
      email: session.email,
      name: session.name,
      role: session.role,
      branchId: session.branchId,
      branchName: session.branchName,
    },
  });
}
