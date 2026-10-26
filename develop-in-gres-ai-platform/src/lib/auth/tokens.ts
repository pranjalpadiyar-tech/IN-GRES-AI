import { SignJWT, jwtVerify } from "jose";
import { randomBytes, createHash } from "crypto";

const ACCESS_TOKEN_TTL_SECONDS = 2 * 60 * 60; // 2 hours (short-lived relative to the 30-day refresh token)
export const REFRESH_TOKEN_TTL_DAYS = 30;

function getSecret() {
  const secret = process.env.AUTH_JWT_SECRET || "ingres-ai-dev-secret-change-me-in-prod";
  return new TextEncoder().encode(secret);
}

export type AccessTokenPayload = {
  sub: string;
  email: string;
  role: string;
  status: string;
};

export async function signAccessToken(payload: AccessTokenPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TOKEN_TTL_SECONDS}s`)
    .setSubject(payload.sub)
    .sign(getSecret());
}

export async function verifyAccessToken(token: string): Promise<AccessTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload as unknown as AccessTokenPayload;
  } catch {
    return null;
  }
}

export function generateOpaqueToken(): string {
  return randomBytes(32).toString("hex");
}

export function hashOpaqueToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export const ACCESS_TOKEN_MAX_AGE = ACCESS_TOKEN_TTL_SECONDS;
export const REFRESH_TOKEN_MAX_AGE = REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60;
