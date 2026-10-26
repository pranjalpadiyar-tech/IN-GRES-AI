import { requireAdmin, isErrorResult, jsonOk } from "@/lib/api";
import { ROLE_PERMISSIONS } from "@/lib/auth/rbac";

export async function GET() {
  const admin = await requireAdmin();
  if (isErrorResult(admin)) return admin.error;

  return jsonOk({
    roles: Object.entries(ROLE_PERMISSIONS).map(([role, permissions]) => ({ role, permissions })),
  });
}
