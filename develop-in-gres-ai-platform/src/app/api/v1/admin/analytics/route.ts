import { sql } from "drizzle-orm";
import { db } from "@/db";
import { conversations, messages, chatbotFeedback } from "@/db/schema";
import { requireAdmin, isErrorResult, jsonOk } from "@/lib/api";

export async function GET() {
  const admin = await requireAdmin();
  if (isErrorResult(admin)) return admin.error;

  const [dailyConversations, feedbackBreakdown, messageVolume] = await Promise.all([
    db.execute(sql`
      select date_trunc('day', created_at)::date as day, count(*)::int as count
      from ${conversations}
      where created_at > now() - interval '30 days'
      group by 1 order by 1
    `),
    db.execute(sql`
      select rating, count(*)::int as count from ${chatbotFeedback} group by rating
    `),
    db.execute(sql`
      select date_trunc('day', created_at)::date as day, count(*)::int as count
      from ${messages}
      where created_at > now() - interval '30 days'
      group by 1 order by 1
    `),
  ]);

  return jsonOk({
    dailyConversations: dailyConversations.rows,
    feedbackBreakdown: feedbackBreakdown.rows,
    dailyMessages: messageVolume.rows,
  });
}
