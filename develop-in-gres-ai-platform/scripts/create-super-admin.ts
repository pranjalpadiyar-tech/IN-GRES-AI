// Secure, controlled bootstrap command for creating the first IN-GRES AI
// super administrator account. This must be run from a trusted shell
// (server/CI), never exposed via a public API endpoint.
//
// Usage:
//   SUPER_ADMIN_EMAIL=admin@example.com SUPER_ADMIN_PASSWORD=ChangeMe123! SUPER_ADMIN_NAME="Site Admin" \
//     npx tsx scripts/create-super-admin.ts

import "dotenv/config";
import { eq } from "drizzle-orm";
import { db, pool } from "../src/db";
import { users } from "../src/db/schema";
import { hashPassword, normalizeEmail } from "../src/lib/auth/password";

async function main() {
  const email = process.env.SUPER_ADMIN_EMAIL;
  const password = process.env.SUPER_ADMIN_PASSWORD;
  const name = process.env.SUPER_ADMIN_NAME || "IN-GRES AI Administrator";

  if (!email || !password) {
    console.error(
      "Missing SUPER_ADMIN_EMAIL or SUPER_ADMIN_PASSWORD environment variables.\n" +
        "Example:\n" +
        '  SUPER_ADMIN_EMAIL=admin@example.com SUPER_ADMIN_PASSWORD="StrongP@ssw0rd!" npx tsx scripts/create-super-admin.ts'
    );
    process.exit(1);
  }

  if (password.length < 10) {
    console.error("SUPER_ADMIN_PASSWORD must be at least 10 characters for a privileged account.");
    process.exit(1);
  }

  const normalizedEmail = normalizeEmail(email);
  const [existing] = await db.select().from(users).where(eq(users.normalizedEmail, normalizedEmail)).limit(1);

  const passwordHash = await hashPassword(password);

  if (existing) {
    await db
      .update(users)
      .set({ role: "super_admin", status: "active", passwordHash, emailVerified: true, updatedAt: new Date() })
      .where(eq(users.id, existing.id));
    console.log(`Updated existing user ${email} to role super_admin.`);
  } else {
    await db.insert(users).values({
      name,
      email,
      normalizedEmail,
      passwordHash,
      role: "super_admin",
      status: "active",
      emailVerified: true,
    });
    console.log(`Created new super administrator account: ${email}`);
  }

  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
