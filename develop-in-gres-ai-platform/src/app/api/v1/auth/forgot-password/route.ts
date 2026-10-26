import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, passwordResetTokens } from "@/db/schema";
import { forgotPasswordSchema } from "@/lib/validation";
import { normalizeEmail } from "@/lib/auth/password";
import { generateOpaqueToken, hashOpaqueToken } from "@/lib/auth/tokens";
import { rateLimit, clientKeyFromRequest } from "@/lib/auth/rateLimit";
import { jsonError, jsonOk } from "@/lib/api";

const GENERIC_MESSAGE =
  "If an account exists with that email address, a password reset link has been sent.";

export async function POST(req: Request) {
  const limit = rateLimit(clientKeyFromRequest(req, "forgot-password"), 5, 10 * 60 * 1000);
  if (!limit.allowed) {
    return jsonError("Too many requests. Please try again later.", 429);
  }

  const body = await req.json().catch(() => null);
  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid input.", 422);
  }

  const normalizedEmail = normalizeEmail(parsed.data.email);
  const [user] = await db.select().from(users).where(eq(users.normalizedEmail, normalizedEmail)).limit(1);

  // Always respond generically to prevent account enumeration.
  if (!user || !user.passwordHash) {
    return jsonOk({ message: GENERIC_MESSAGE });
  }

  const token = generateOpaqueToken();
  const tokenHash = hashOpaqueToken(token);
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  await db.insert(passwordResetTokens).values({
    userId: user.id,
    tokenHash,
    expiresAt,
  });

  // In a production deployment this token would be emailed via a configured
  // transactional email provider (SMTP/SendGrid/SES). No email provider is
  // configured in this sandbox, so we log it server-side only — the raw
  // token is never included in the API response.
  console.info(
    `[IN-GRES AI] Password reset requested for ${user.email}. Reset link: /reset-password?token=${token} (expires in 1 hour). Configure an email provider via EMAIL_PROVIDER env vars to deliver this automatically.`
  );

  return jsonOk({ message: GENERIC_MESSAGE });
}
