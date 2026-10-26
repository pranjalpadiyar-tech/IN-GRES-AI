import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { documentChunks, documents } from "@/db/schema";
import type { Citation } from "@/db/schema";
import { searchKnowledgeBase } from "./knowledgeBase";
import { streamChatCompletion, getAiConfig, type ChatTurn } from "./provider";
import { getLanguage } from "@/lib/i18n/languages";

export type RetrievedContext = {
  citations: Citation[];
  contextText: string;
};

async function retrieveFromUserDocuments(ownerId: string, query: string): Promise<Citation[]> {
  const terms = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2)
    .slice(0, 6);

  if (terms.length === 0) return [];

  const ownerDocs = await db.select().from(documents).where(eq(documents.ownerId, ownerId));
  if (ownerDocs.length === 0) return [];
  const docIds = ownerDocs.map((d) => d.id);
  const chunks = await db
    .select()
    .from(documentChunks)
    .where(inArray(documentChunks.documentId, docIds));

  const docById = new Map(ownerDocs.map((d) => [d.id, d]));
  const scored = chunks
    .map((chunk) => {
      const text = chunk.content.toLowerCase();
      const score = terms.reduce((acc, t) => acc + (text.includes(t) ? 1 : 0), 0);
      return { chunk, score };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return scored.map(({ chunk }) => {
    const doc = docById.get(chunk.documentId)!;
    return {
      title: doc.title,
      sourceOrg: doc.sourceOrg ?? "User upload",
      page: chunk.pageNumber ?? undefined,
      url: doc.sourceUrl ?? undefined,
      snippet: chunk.content.slice(0, 220),
    };
  });
}

export async function retrieveContext(userId: string, query: string): Promise<RetrievedContext> {
  const kbEntries = searchKnowledgeBase(query, 2);
  const docCitations = await retrieveFromUserDocuments(userId, query);

  const kbCitations: Citation[] = kbEntries.map((e) => ({
    title: e.title,
    sourceOrg: e.sourceOrg,
    url: e.url,
    snippet: e.content.slice(0, 220),
  }));

  const citations = [...docCitations, ...kbCitations];
  const contextText = [
    ...kbEntries.map((e) => `Source: ${e.title} (${e.sourceOrg})\n${e.content}`),
    ...docCitations.map((c) => `Source: ${c.title} (${c.sourceOrg}${c.page ? `, p.${c.page}` : ""})\n${c.snippet}`),
  ].join("\n\n");

  return { citations, contextText };
}

function fallbackCompose(query: string, context: RetrievedContext, language: string): string {
  const lang = getLanguage(language);
  const intro =
    language === "hi"
      ? "आपके प्रश्न के आधार पर, यहाँ उपलब्ध सत्यापित जानकारी का सारांश है:"
      : "Based on your question, here is a summary grounded in the available verified sources:";

  const noEvidence =
    language === "hi"
      ? "क्षमा करें, मेरे पास इस विशिष्ट प्रश्न के लिए पर्याप्त सत्यापित प्रमाण नहीं है। कृपया कोई दस्तावेज़ अपलोड करें या अधिक विशिष्ट प्रश्न पूछें।"
      : "I don't have sufficient verified evidence for this specific question yet. Try uploading a relevant report or asking a more specific question about a state, district, or time period.";

  if (!context.contextText.trim()) {
    return noEvidence;
  }

  const bulletPoints = context.citations
    .slice(0, 3)
    .map((c) => `- **${c.title}** (${c.sourceOrg}): ${c.snippet}`)
    .join("\n");

  const languageNote =
    lang.chat === "best-effort"
      ? `\n\n_Note: Full conversational fluency in ${lang.englishName} is best-effort; for complete accuracy consider English or Hindi._`
      : "";

  return `${intro}\n\n${bulletPoints}\n\nThis is a demonstration knowledge base response. Connect a configured LLM provider (OPENAI_API_KEY) for fully generative, model-driven answers grounded in this same retrieved context.${languageNote}`;
}

export async function* generateAnswer(params: {
  userId: string;
  query: string;
  history: ChatTurn[];
  language: string;
}): AsyncGenerator<string, { citations: Citation[]; followUps: string[] }> {
  const context = await retrieveContext(params.userId, params.query);
  const config = getAiConfig();

  if (config.configured) {
    const systemPrompt: ChatTurn = {
      role: "system",
      content: `You are IN-GRES AI, a grounded groundwater research assistant for India. Answer the user's question strictly using the provided context when relevant, in the user's preferred language (${params.language}). If the context is insufficient, clearly say so instead of inventing data. Always be concise, use markdown, and cite sources inline using [Source Title] where appropriate.\n\nContext:\n${context.contextText}`,
    };
    const turns: ChatTurn[] = [systemPrompt, ...params.history, { role: "user", content: params.query }];
    let full = "";
    for await (const token of streamChatCompletion(turns)) {
      full += token;
      yield token;
    }
    return { citations: context.citations, followUps: buildFollowUps(params.query) };
  }

  const text = fallbackCompose(params.query, context, params.language);
  for (const chunk of text.split(" ")) {
    yield chunk + " ";
  }
  return { citations: context.citations, followUps: buildFollowUps(params.query) };
}

function buildFollowUps(query: string): string[] {
  const base = [
    "What is the current stage of groundwater extraction in this region?",
    "How has the post-monsoon water level changed over the last 5 years?",
    "Which districts nearby are categorised as Over-Exploited?",
  ];
  if (/hindi|हिन्दी/i.test(query)) {
    return [
      "भूजल पुनर्भरण की प्रक्रिया को और विस्तार से समझाएं।",
      "मेरे जिले का डेटा कैसे देखें?",
      "भूजल स्तर में सुधार के उपाय क्या हैं?",
    ];
  }
  return base;
}

export function generateConversationTitle(firstMessage: string): string {
  const cleaned = firstMessage.trim().replace(/\s+/g, " ");
  if (cleaned.length <= 60) return cleaned || "New conversation";
  return cleaned.slice(0, 57) + "...";
}
