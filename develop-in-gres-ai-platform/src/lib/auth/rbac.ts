export type Role = "user" | "researcher" | "admin" | "super_admin";

export const ROLE_PERMISSIONS: Record<Role, string[]> = {
  user: [
    "chat.use",
    "conversations.manage.own",
    "analytics.view",
    "documents.upload.own",
    "reports.manage.own",
    "settings.manage.own",
  ],
  researcher: [
    "chat.use",
    "conversations.manage.own",
    "analytics.view",
    "documents.upload.own",
    "documents.manage.assigned",
    "datasets.import",
    "reports.manage.own",
    "settings.manage.own",
  ],
  admin: [
    "users.manage",
    "documents.manage",
    "datasets.manage",
    "ai.monitor",
    "ai.configure",
    "analytics.operational",
    "audit.view",
    "settings.manage.system",
  ],
  super_admin: [
    "users.manage",
    "admins.manage",
    "roles.manage",
    "security.configure",
    "documents.manage",
    "datasets.manage",
    "ai.monitor",
    "ai.configure",
    "analytics.operational",
    "audit.view",
    "settings.manage.system",
  ],
};

export function roleHasPermission(role: Role, permission: string): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function isAdminRole(role: string): role is "admin" | "super_admin" {
  return role === "admin" || role === "super_admin";
}

export const ALL_ROLES: Role[] = ["user", "researcher", "admin", "super_admin"];
export const ASSIGNABLE_BY_ADMIN: Role[] = ["user", "researcher", "admin"];
export const ASSIGNABLE_BY_SUPER_ADMIN: Role[] = ["user", "researcher", "admin", "super_admin"];
