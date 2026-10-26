"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "./apiClient";

export type ConversationSummary = {
  id: string;
  title: string;
  pinned: boolean;
  language: string;
  createdAt: string;
  updatedAt: string;
};

export function useConversations() {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (search?: string) => {
    setLoading(true);
    try {
      const res = await api.get("/conversations", { params: search ? { search } : undefined });
      setConversations(res.data.conversations);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const createConversation = useCallback(async () => {
    const res = await api.post("/conversations", {});
    setConversations((prev) => [res.data.conversation, ...prev]);
    return res.data.conversation as ConversationSummary;
  }, []);

  const renameConversation = useCallback(async (id: string, title: string) => {
    const res = await api.patch(`/conversations/${id}`, { title });
    setConversations((prev) => prev.map((c) => (c.id === id ? res.data.conversation : c)));
  }, []);

  const togglePin = useCallback(async (id: string, pinned: boolean) => {
    const res = await api.patch(`/conversations/${id}`, { pinned });
    setConversations((prev) => prev.map((c) => (c.id === id ? res.data.conversation : c)));
  }, []);

  const deleteConversation = useCallback(async (id: string) => {
    await api.delete(`/conversations/${id}`);
    setConversations((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const upsertLocal = useCallback((conversation: ConversationSummary) => {
    setConversations((prev) => {
      const exists = prev.some((c) => c.id === conversation.id);
      if (exists) return prev.map((c) => (c.id === conversation.id ? conversation : c));
      return [conversation, ...prev];
    });
  }, []);

  return { conversations, loading, load, createConversation, renameConversation, togglePin, deleteConversation, upsertLocal };
}

export function groupConversations(conversations: ConversationSummary[]) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday.getTime() - 86400000);
  const sevenDaysAgo = new Date(startOfToday.getTime() - 7 * 86400000);

  const groups: Record<string, ConversationSummary[]> = {
    Pinned: [],
    Today: [],
    Yesterday: [],
    "Previous 7 Days": [],
    Older: [],
  };

  for (const c of conversations) {
    if (c.pinned) {
      groups.Pinned.push(c);
      continue;
    }
    const updated = new Date(c.updatedAt);
    if (updated >= startOfToday) groups.Today.push(c);
    else if (updated >= startOfYesterday) groups.Yesterday.push(c);
    else if (updated >= sevenDaysAgo) groups["Previous 7 Days"].push(c);
    else groups.Older.push(c);
  }

  return Object.entries(groups).filter(([, items]) => items.length > 0);
}
