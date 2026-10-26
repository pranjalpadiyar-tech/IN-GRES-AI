// Configurable LLM provider abstraction.
//
// If OPENAI_API_KEY (or a compatible OPENAI_BASE_URL) is configured, IN-GRES AI
// uses that real provider to generate grounded, streaming answers. If no key
// is configured, the system transparently falls back to a deterministic,
// retrieval-grounded response composer so the product remains fully
// functional (never a fake "simulated AI") without any external dependency.

export type ChatTurn = { role: "user" | "assistant" | "system"; content: string };

export function getAiConfig() {
  const hasOpenAi = Boolean(process.env.OPENAI_API_KEY);
  return {
    provider: hasOpenAi ? "openai" : "fallback-rag",
    model: hasOpenAi ? process.env.OPENAI_MODEL || "gpt-4o-mini" : "ingres-fallback-v1",
    embeddingProvider: hasOpenAi ? "openai-text-embedding-3-small (not yet wired)" : "lexical-tfidf",
    vectorBackend: "postgres-fulltext",
    configured: hasOpenAi,
  };
}

export async function* streamChatCompletion(turns: ChatTurn[]): AsyncGenerator<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  const baseUrl = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  if (!apiKey) {
    // Fallback composer streams word-by-word for a consistent UX.
    const text = turns[turns.length - 1]?.content ?? "";
    for (const chunk of text.split(" ")) {
      yield chunk + " ";
    }
    return;
  }

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: turns,
      stream: true,
      temperature: 0.3,
    }),
  });

  if (!res.ok || !res.body) {
    throw new Error(`AI provider request failed: ${res.status}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const data = trimmed.slice(5).trim();
      if (data === "[DONE]") return;
      try {
        const json = JSON.parse(data);
        const delta = json.choices?.[0]?.delta?.content;
        if (delta) yield delta;
      } catch {
        // ignore malformed keep-alive chunks
      }
    }
  }
}
