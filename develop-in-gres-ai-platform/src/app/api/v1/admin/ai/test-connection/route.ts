import { requireAdmin, isErrorResult, jsonOk } from "@/lib/api";
import { getAiConfig } from "@/lib/ai/provider";

export async function POST() {
  const admin = await requireAdmin();
  if (isErrorResult(admin)) return admin.error;

  const config = getAiConfig();
  if (!config.configured) {
    return jsonOk({
      success: false,
      message: "No AI provider configured — running on the deterministic fallback composer.",
    });
  }

  try {
    const apiKey = process.env.OPENAI_API_KEY!;
    const baseUrl = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";
    const res = await fetch(`${baseUrl}/models`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!res.ok) {
      return jsonOk({ success: false, message: `Provider responded with status ${res.status}.` });
    }
    return jsonOk({ success: true, message: "Successfully connected to the configured AI provider." });
  } catch (err) {
    return jsonOk({ success: false, message: `Connection failed: ${(err as Error).message}` });
  }
}
