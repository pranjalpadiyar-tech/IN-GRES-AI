import { NextResponse } from "next/server";
import { getCurrentUser, type SessionUser } from "@/lib/auth/session";
import { isAdminRole } from "@/lib/auth/rbac";

export function jsonError(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

export function jsonOk<T extends Record<string, unknown>>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export async function requireUser(): Promise<SessionUser | null> {
  return getCurrentUser();
}

export async function requireAdmin(): Promise<SessionUser | { error: NextResponse }> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: jsonError("Authentication required.", 401) };
  }
  if (!isAdminRole(user.role)) {
    return { error: jsonError("Access denied. Administrator privileges are required.", 403) };
  }
  return user;
}

export function isErrorResult<T>(value: T | { error: NextResponse }): value is { error: NextResponse } {
  return typeof value === "object" && value !== null && "error" in value;
}
