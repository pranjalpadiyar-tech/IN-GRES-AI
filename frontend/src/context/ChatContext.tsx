import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { api } from '../services/api';
import { Conversation, Message } from '../types';

interface ChatContextType {
  conversations: Conversation[];
  activeConversation: Conversation | null;
  messages: Message[];
  loading: boolean;
  generating: boolean;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  loadConversations: () => Promise<void>;
  selectConversation: (id: string) => Promise<void>;
  createNewChat: () => void;
  sendMessage: (content: string, language?: string) => Promise<void>;
  stopGeneration: () => void;
  renameConversation: (id: string, newTitle: string) => Promise<void>;
  deleteConversation: (id: string) => Promise<void>;
  togglePinConversation: (id: string) => Promise<void>;
  submitFeedback: (messageId: string, rating: number, comment?: string) => Promise<void>;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [generating, setGenerating] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const abortControllerRef = useRef<AbortController | null>(null);

  const loadConversations = async () => {
    const token = localStorage.getItem('ingres_access_token');
    if (!token) {
      setConversations([]);
      return;
    }
    try {
      const res = await api.get('/conversations');
      setConversations(res.data);
    } catch (e) {
      console.error('Failed to load conversations', e);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  const selectConversation = async (id: string) => {
    setLoading(true);
    try {
      const res = await api.get(`/conversations/${id}`);
      setActiveConversation({
        id: res.data.id,
        user_id: res.data.user_id,
        title: res.data.title,
        pinned: res.data.pinned,
        message_count: res.data.message_count,
        created_at: res.data.created_at,
        updated_at: res.data.updated_at,
        last_message_preview: res.data.last_message_preview,
      });
      setMessages(res.data.messages || []);
    } catch (e) {
      console.error('Failed to load conversation details', e);
    } finally {
      setLoading(false);
    }
  };

  const createNewChat = () => {
    setActiveConversation(null);
    setMessages([]);
  };

  const sendMessage = async (content: string, language: string = 'en') => {
    if (!content.trim() || generating) return;

    // Optimistically add user message
    const tempUserMsg: Message = {
      id: 'temp-' + Date.now(),
      conversation_id: activeConversation?.id || '',
      role: 'user',
      content,
      citations: [],
      language,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);
    setGenerating(true);

    // Placeholder assistant message for streaming
    const tempAsstId = 'stream-' + Date.now();
    const tempAsstMsg: Message = {
      id: tempAsstId,
      conversation_id: activeConversation?.id || '',
      role: 'assistant',
      content: '',
      citations: [],
      language,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempAsstMsg]);

    abortControllerRef.current = new AbortController();

    try {
      let token = localStorage.getItem('ingres_access_token');
      let response = await fetch('/api/v1/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          conversation_id: activeConversation?.id || null,
          message: content,
          language,
          stream: true,
        }),
        signal: abortControllerRef.current.signal,
      });

      // Handle token expiration: attempt refresh and retry
      if (response.status === 401 && token) {
        try {
          const refreshRes = await fetch('/api/v1/auth/refresh', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
          });
          if (refreshRes.ok) {
            const refreshData = await refreshRes.json();
            token = refreshData.access_token;
            if (token) {
              localStorage.setItem('ingres_access_token', token);
              response = await fetch('/api/v1/chat', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                  conversation_id: activeConversation?.id || null,
                  message: content,
                  language,
                  stream: true,
                }),
                signal: abortControllerRef.current.signal,
              });
            }
          } else {
            // Expired refresh token: clear and retry as public guest
            localStorage.removeItem('ingres_access_token');
            response = await fetch('/api/v1/chat', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                conversation_id: null,
                message: content,
                language,
                stream: true,
              }),
              signal: abortControllerRef.current.signal,
            });
          }
        } catch {
          // If refresh request throws, continue to response check
        }
      }

      if (!response.ok) {
        let errDetail = response.statusText;
        try {
          const errData = await response.json();
          if (errData?.detail) errDetail = errData.detail;
        } catch { }
        throw new Error(`Chat error: ${errDetail}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let streamedContent = '';
      let streamBuffer = '';

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          streamBuffer += decoder.decode(value, { stream: true });
          const parts = streamBuffer.split('\n\n');
          // Keep the last part in buffer in case it is incomplete
          streamBuffer = parts.pop() || '';

          for (const part of parts) {
            const trimmed = part.trim();
            if (!trimmed) continue;

            const lines = trimmed.split('\n');
            for (const line of lines) {
              if (line.startsWith('data: ')) {
                try {
                  const data = JSON.parse(line.slice(6));
                  if (data.token) {
                    streamedContent += data.token;
                    setMessages((prev) =>
                      prev.map((m) => (m.id === tempAsstId ? { ...m, content: streamedContent } : m))
                    );
                  }
                  if (data.done) {
                    const finalContent = data.content || streamedContent;
                    setMessages((prev) =>
                      prev.map((m) =>
                        m.id === tempAsstId
                          ? {
                              ...m,
                              id: data.message_id || tempAsstId,
                              content: finalContent || m.content,
                              conversation_id: data.conversation_id,
                              citations: data.citations || [],
                            }
                          : m
                      )
                    );
                    // Refresh conversation list & active conversation
                    await loadConversations();
                    if (!activeConversation && data.conversation_id) {
                      try {
                        const newConvRes = await api.get(`/conversations/${data.conversation_id}`);
                        setActiveConversation({
                          id: newConvRes.data.id,
                          user_id: newConvRes.data.user_id,
                          title: newConvRes.data.title,
                          pinned: newConvRes.data.pinned,
                          message_count: newConvRes.data.message_count,
                          created_at: newConvRes.data.created_at,
                          updated_at: newConvRes.data.updated_at,
                          last_message_preview: newConvRes.data.last_message_preview,
                        });
                        if (newConvRes.data.messages && newConvRes.data.messages.length > 0) {
                          setMessages(newConvRes.data.messages);
                        }
                      } catch (convErr) {
                        console.error('Failed to reload active conversation', convErr);
                      }
                    }
                  }
                } catch (err) {
                  // Ignore partial JSON parse errors
                }
              }
            }
          }
        }
      }
    } catch (e: any) {
      if (e.name !== 'AbortError') {
        console.error('Chat error', e);
        const errorText =
          e.message && e.message.startsWith('Chat error: ')
            ? e.message.replace('Chat error: ', '')
            : 'I encountered an error connecting to the groundwater intelligence service. Please check your network or try again.';
        setMessages((prev) =>
          prev.map((m) =>
            m.id === tempAsstId
              ? {
                  ...m,
                  content: errorText,
                }
              : m
          )
        );
      }
    } finally {
      setGenerating(false);
      abortControllerRef.current = null;
    }
  };

  const stopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setGenerating(false);
    }
  };

  const renameConversation = async (id: string, newTitle: string) => {
    try {
      await api.patch(`/conversations/${id}`, { title: newTitle });
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, title: newTitle } : c))
      );
      if (activeConversation?.id === id) {
        setActiveConversation((prev) => (prev ? { ...prev, title: newTitle } : null));
      }
    } catch (e) {
      console.error('Failed to rename conversation', e);
    }
  };

  const deleteConversation = async (id: string) => {
    try {
      await api.delete(`/conversations/${id}`);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConversation?.id === id) {
        createNewChat();
      }
    } catch (e) {
      console.error('Failed to delete conversation', e);
    }
  };

  const togglePinConversation = async (id: string) => {
    const target = conversations.find((c) => c.id === id);
    if (!target) return;
    try {
      const newPinState = !target.pinned;
      await api.patch(`/conversations/${id}`, { pinned: newPinState });
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, pinned: newPinState } : c))
      );
    } catch (e) {
      console.error('Failed to pin conversation', e);
    }
  };

  const submitFeedback = async (messageId: string, rating: number, comment?: string) => {
    try {
      await api.post('/chat/feedback', { message_id: messageId, rating, comment });
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, feedback: rating } : m))
      );
    } catch (e) {
      console.error('Failed to submit feedback', e);
    }
  };

  return (
    <ChatContext.Provider
      value={{
        conversations,
        activeConversation,
        messages,
        loading,
        generating,
        searchQuery,
        setSearchQuery,
        loadConversations,
        selectConversation,
        createNewChat,
        sendMessage,
        stopGeneration,
        renameConversation,
        deleteConversation,
        togglePinConversation,
        submitFeedback,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};
