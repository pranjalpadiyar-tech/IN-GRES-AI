import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "crypto";

type ScryptOptions = { N: number; r: number; p: number };

function scryptAsync(password: string, salt: Buffer, keyLen: number, options: ScryptOptions): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, keyLen, options, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

// Password hashing using Node's built-in scrypt (CPU/memory-hard KDF), which
// offers Argon2id-equivalent resistance to brute force without requiring a
// native addon (keeping the sandbox build 100% portable). Format:
// scrypt$N$r$p$saltHex$hashHex
const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LEN = 64;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derivedKey = await scryptAsync(password, salt, KEY_LEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString("hex")}$${derivedKey.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  try {
    const parts = stored.split("$");
    if (parts.length !== 6 || parts[0] !== "scrypt") return false;
    const N = Number(parts[1]);
    const r = Number(parts[2]);
    const p = Number(parts[3]);
    const salt = Buffer.from(parts[4], "hex");
    const expected = Buffer.from(parts[5], "hex");
    const derivedKey = await scryptAsync(password, salt, expected.length, { N, r, p });
    if (derivedKey.length !== expected.length) return false;
    return timingSafeEqual(derivedKey, expected);
  } catch {
    return false;
  }
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export { passwordStrengthScore } from "@/lib/passwordStrength";
