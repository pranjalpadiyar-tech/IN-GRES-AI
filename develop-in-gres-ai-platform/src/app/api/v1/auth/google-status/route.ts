import { googleOAuthConfigured } from "@/lib/auth/google";
import { jsonOk } from "@/lib/api";

export async function GET() {
  return jsonOk({
    configured: googleOAuthConfigured(),
    message: googleOAuthConfigured()
      ? undefined
      : "Google sign-in is not configured. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REDIRECT_URI to enable it.",
  });
}
