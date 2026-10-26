import { requireAdmin, isErrorResult, jsonOk } from "@/lib/api";
import { ROLE_PERMISSIONS } from "@/lib/auth/rbac";

export async function GET() {
  const admin = await requireAdmin();
  if (isErrorResult(admin)) return admin.error;

  const allPermissions = Array.from(new Set(Object.values(ROLE_PERMISSIONS).flat())).sort();
  return jsonOk({ permissions: allPermissions });
}
