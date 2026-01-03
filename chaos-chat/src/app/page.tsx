"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { MessageList, Message as DisplayMessage } from "@/components/chat/message-list";
import { ChatInput } from "@/components/chat/chat-input";
import { SettingsDialog } from "@/components/settings/settings-dialog";
import { Toaster } from "@/components/ui/sonner";
import { useSettingsStore } from "@/store/settings";
import { useChatStore, ChatSession, Message } from "@/store/chat";
import { useAuth } from "@/hooks/use-auth";
import {
  getChats,
  createChat,
  updateChat,
  deleteChat,
  DbChat,
} from "@/lib/supabase/database";
import { toast } from "sonner";

const AVAILABLE_MODELS = [
  "deepseek-ai/DeepSeek-V3",
  "deepseek-ai/DeepSeek-R1",
  "Qwen/Qwen2.5-72B-Instruct",
  "meta-llama/Llama-3.3-70B-Instruct",
];

export default function Home() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [cloudSessions, setCloudSessions] = useState<ChatSession[]>([]);
  const [currentCloudChatId, setCurrentCloudChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const { user, loading: authLoading } = useAuth();
  const { apiKey, baseUrl, model, systemPrompt, isChaosMode, setModel, setIsChaosMode } =
    useSettingsStore();
  const {
    sessions: localSessions,
    currentSessionId: localCurrentSessionId,
    createSession: createLocalSession,
    deleteSession: deleteLocalSession,
    setCurrentSession: setLocalCurrentSession,
    getCurrentSession: getLocalCurrentSession,
    addMessage: addLocalMessage,
    updateSessionTitle: updateLocalSessionTitle,
  } = useChatStore();

  // Use cloud or local sessions based on auth state
  const isAuthenticated = !!user;
  const sessions = isAuthenticated ? cloudSessions : localSessions;
  const currentSessionId = isAuthenticated ? currentCloudChatId : localCurrentSessionId;

  // Load cloud sessions
  const loadCloudSessions = useCallback(async () => {
    if (!user) return;
    const chats = await getChats();
    const converted: ChatSession[] = chats.map((chat: DbChat) => ({
      id: chat.id,
      title: chat.title,
      messages: chat.messages.map((m) => ({
        ...m,
        createdAt: new Date(m.createdAt),
      })),
      createdAt: new Date(chat.created_at),
      updatedAt: new Date(chat.updated_at),
    }));
    setCloudSessions(converted);
  }, [user]);

  // Hydration fix
  useEffect(() => {
    setMounted(true);
  }, []);

  // Load cloud sessions when authenticated
  useEffect(() => {
    if (user && !authLoading) {
      loadCloudSessions();
    }
  }, [user, authLoading, loadCloudSessions]);

  // Load messages when session changes
  useEffect(() => {
    if (isAuthenticated) {
      const currentChat = cloudSessions.find((s) => s.id === currentCloudChatId);
      if (currentChat) {
        setMessages(
          currentChat.messages.map((m: Message) => ({
            id: m.id,
            role: m.role,
            content: m.content,
          }))
        );
      } else {
        setMessages([]);
      }
    } else {
      const localSession = getLocalCurrentSession();
      if (localSession) {
        setMessages(
          localSession.messages.map((m: Message) => ({
            id: m.id,
            role: m.role,
            content: m.content,
          }))
        );
      } else {
        setMessages([]);
      }
    }
  }, [currentSessionId, isAuthenticated, cloudSessions, currentCloudChatId, getLocalCurrentSession]);

  const handleNewChat = async () => {
    if (isAuthenticated) {
      const newChat = await createChat("New Chat", []);
      if (newChat) {
        setCurrentCloudChatId(newChat.id);
        await loadCloudSessions();
      }
    } else {
      createLocalSession();
    }
    setMessages([]);
  };

  const handleSelectSession = (id: string) => {
    if (isAuthenticated) {
      setCurrentCloudChatId(id);
    } else {
      setLocalCurrentSession(id);
    }
  };

  const handleDeleteSession = async (id: string) => {
    if (isAuthenticated) {
      await deleteChat(id);
      if (currentCloudChatId === id) {
        setCurrentCloudChatId(null);
        setMessages([]);
      }
      await loadCloudSessions();
    } else {
      deleteLocalSession(id);
      if (localCurrentSessionId === id) {
        setMessages([]);
      }
    }
  };

  const handleSendMessage = async (content: string) => {
    if (!apiKey) {
      toast.error("Please configure your API key in Settings");
      setSettingsOpen(true);
      return;
    }

    let sessionId = currentSessionId;

    // Create session if needed
    if (isAuthenticated) {
      if (!sessionId) {
        const newChat = await createChat(
          content.slice(0, 30) + (content.length > 30 ? "..." : ""),
          []
        );
        if (newChat) {
          sessionId = newChat.id;
          setCurrentCloudChatId(newChat.id);
        }
      }
    } else {
      if (!sessionId) {
        sessionId = createLocalSession();
      }
    }

    // Add user message to UI
    const userMessage: DisplayMessage = {
      id: Date.now().toString(),
      role: "user",
      content,
    };
    setMessages((prev) => [...prev, userMessage]);

    // Update session title on first message
    if (!isAuthenticated && sessionId) {
      const session = localSessions.find((s) => s.id === sessionId);
      if (session && session.messages.length === 0) {
        updateLocalSessionTitle(
          sessionId,
          content.slice(0, 30) + (content.length > 30 ? "..." : "")
        );
      }
      addLocalMessage(sessionId, { role: "user", content });
    }

    // Start streaming
    setIsLoading(true);
    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages, userMessage].map((m) => ({
            role: m.role,
            content: m.content,
          })),
          apiKey,
          baseUrl,
          model,
          systemPrompt,
          chaosMode: isChaosMode,
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to send message");
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let assistantContent = "";
      const assistantId = (Date.now() + 1).toString();

      // Add empty assistant message
      setMessages((prev) => [
        ...prev,
        { id: assistantId, role: "assistant", content: "" },
      ]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        assistantContent += chunk;

        // Update assistant message
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: assistantContent } : m
          )
        );
      }

      // Save to storage
      if (isAuthenticated && sessionId) {
        const currentChat = cloudSessions.find((s) => s.id === sessionId);
        const newMessages = [
          ...(currentChat?.messages || []),
          {
            id: userMessage.id,
            role: "user" as const,
            content,
            createdAt: new Date(),
          },
          {
            id: assistantId,
            role: "assistant" as const,
            content: assistantContent,
            createdAt: new Date(),
          },
        ];
        await updateChat(sessionId, {
          messages: newMessages.map((m) => ({
            ...m,
            createdAt: m.createdAt instanceof Date ? m.createdAt.toISOString() : m.createdAt,
          })),
        });
        await loadCloudSessions();
      } else if (sessionId) {
        addLocalMessage(sessionId, {
          role: "assistant",
          content: assistantContent,
        });
      }
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") {
        toast.error(error.message);
        // Remove the empty assistant message on error
        setMessages((prev) => prev.filter((m) => m.content !== ""));
      }
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  if (!mounted || authLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <div className="h-screen flex">
      <Sidebar
        sessions={sessions}
        currentSessionId={currentSessionId}
        onNewChat={handleNewChat}
        onSelectSession={handleSelectSession}
        onDeleteSession={handleDeleteSession}
        user={user}
      />

      <main className="flex-1 flex flex-col min-w-0">
        <Header
          currentModel={model}
          availableModels={AVAILABLE_MODELS}
          onModelChange={setModel}
          onOpenSettings={() => setSettingsOpen(true)}
          user={user}
        />

        <MessageList messages={messages} isLoading={isLoading} />

        <ChatInput
          onSubmit={handleSendMessage}
          isLoading={isLoading}
          isChaosMode={isChaosMode}
          onChaosModeChange={setIsChaosMode}
        />
      </main>

      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
      <Toaster position="top-right" />
    </div>
  );
}
