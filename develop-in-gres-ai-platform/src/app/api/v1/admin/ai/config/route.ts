import { requireAdmin, isErrorResult, jsonOk } from "@/lib/api";
import { getAiConfig } from "@/lib/ai/provider";
import { LANGUAGES } from "@/lib/i18n/languages";

export async function GET() {
  const admin = await requireAdmin();
  if (isErrorResult(admin)) return admin.error;

  const config = getAiConfig();

  return jsonOk({
    config,
    languageCapabilities: LANGUAGES,
    note: config.configured
      ? "A real LLM provider is configured and active."
      : "No LLM API key is configured. IN-GRES AI is running the deterministic retrieval-grounded fallback composer. Set OPENAI_API_KEY (and optionally OPENAI_BASE_URL / OPENAI_MODEL) to enable fully generative responses.",
  });
}

// AI provider/model selection is driven by environment variables rather than
// a mutable database row, since credentials must never be stored in plain
// text in the application database. PATCH confirms current config instead of
// silently pretending to change secrets.
export async function PATCH() {
  const admin = await requireAdmin();
  if (isErrorResult(admin)) return admin.error;
  return jsonOk({
    config: getAiConfig(),
    message:
      "AI provider credentials are managed via server environment variables (OPENAI_API_KEY, OPENAI_BASE_URL, OPENAI_MODEL) for security. Update them in your deployment environment and restart the server.",
  });
}
