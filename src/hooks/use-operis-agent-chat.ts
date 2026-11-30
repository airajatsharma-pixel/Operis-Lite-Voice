"use client";

import { useCallback, useRef, useState } from "react";
import { sendOperisAgentMessage } from "@/services/operis-agent";
import type { ChatMessage } from "@/types/ai-chat";

function newMessage(role: ChatMessage["role"], content: string): ChatMessage {
  return {
    id: crypto.randomUUID(),
    role,
    content,
    createdAt: new Date().toISOString(),
  };
}

function createThreadId(): string {
  return crypto.randomUUID();
}

export function useOperisAgentChat() {
  const threadIdRef = useRef(createThreadId());
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessageId, setLoadingMessageId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    const userMessage = newMessage("user", trimmed);
    const assistantId = crypto.randomUUID();
    const assistantPlaceholder = {
      id: assistantId,
      role: "assistant" as const,
      content: "",
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage, assistantPlaceholder]);
    setLoadingMessageId(assistantId);
    setIsLoading(true);
    setError(null);

    try {
      const output = await sendOperisAgentMessage(trimmed, threadIdRef.current);
      setMessages((prev) =>
        prev.map((m) => (m.id === assistantId ? { ...m, content: output } : m))
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong.";
      setError(message);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content: m.content || `Sorry — ${message}`,
              }
            : m
        )
      );
    } finally {
      setIsLoading(false);
      setLoadingMessageId(null);
    }
  }, [isLoading]);

  const clearChat = useCallback(() => {
    threadIdRef.current = createThreadId();
    setMessages([]);
    setError(null);
    setIsLoading(false);
    setLoadingMessageId(null);
  }, []);

  const addVoiceUserMessage = useCallback((text: string) => {
    setMessages((prev) => [...prev, newMessage("user", text)]);
  }, []);

  const addVoiceAssistantMessage = useCallback((text: string) => {
    setMessages((prev) => [...prev, newMessage("assistant", text)]);
  }, []);

  const getThreadId = useCallback(() => threadIdRef.current, []);

  return {
    messages,
    isLoading,
    loadingMessageId,
    error,
    sendMessage,
    clearChat,
    hasMessages: messages.length > 0,
    addVoiceUserMessage,
    addVoiceAssistantMessage,
    getThreadId,
  };
}
