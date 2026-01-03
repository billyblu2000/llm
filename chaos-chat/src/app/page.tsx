"use client";

import { useState, useEffect, useCallback } from "react";
import { useChat, Message as AIMessage } from "ai/react";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { MessageList } from "@/components/chat/message-list";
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

  const {
    messages,
    isLoading,
    append,
    setMessages,
    error,
  } = useChat({
    api: "/api/chat",
    body: {
      apiKey,
      baseUrl,
      model,
      systemPrompt,
      chaosMode: isChaosMode,
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to send message");
    },
    onFinish: async (message: AIMessage) => {
      if (isAuthenticated && currentCloudChatId) {
        // Sync to Supabase
        const currentChat = cloudSessions.find((s) => s.id === currentCloudChatId);
        if (currentChat) {
          const updatedMessages = [
            ...currentChat.messages,
            {
              id: Date.now().toString(),
              role: message.role as "user" | "assistant",
              content: message.content,
              createdAt: new Date(),
            },
          ];
          await updateChat(currentCloudChatId, {
            messages: updatedMessages.map((m) => ({
              ...m,
              createdAt: m.createdAt.toISOString(),
            })),
          });
          // Refresh cloud sessions
          loadCloudSessions();
        }
      } else if (!isAuthenticated && localCurrentSessionId) {
        addLocalMessage(localCurrentSessionId, {
          role: message.role as "user" | "assistant",
          content: message.content,
        });
      }
    },
  });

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
  }, [currentSessionId, isAuthenticated, cloudSessions, currentCloudChatId, setMessages, getLocalCurrentSession]);

  // Show error toast
  useEffect(() => {
    if (error) {
      toast.error(error.message);
    }
  }, [error]);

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

    if (isAuthenticated) {
      if (!sessionId) {
        const newChat = await createChat(
          content.slice(0, 30) + (content.length > 30 ? "..." : ""),
          [
            {
              id: Date.now().toString(),
              role: "user",
              content,
              createdAt: new Date().toISOString(),
            },
          ]
        );
        if (newChat) {
          sessionId = newChat.id;
          setCurrentCloudChatId(newChat.id);
          await loadCloudSessions();
        }
      } else {
        // Add user message to cloud
        const currentChat = cloudSessions.find((s) => s.id === sessionId);
        if (currentChat) {
          const updatedMessages = [
            ...currentChat.messages,
            {
              id: Date.now().toString(),
              role: "user" as const,
              content,
              createdAt: new Date(),
            },
          ];
          await updateChat(sessionId, {
            messages: updatedMessages.map((m) => ({
              ...m,
              createdAt: m.createdAt instanceof Date ? m.createdAt.toISOString() : m.createdAt,
            })),
            title:
              currentChat.messages.length === 0
                ? content.slice(0, 30) + (content.length > 30 ? "..." : "")
                : currentChat.title,
          });
          await loadCloudSessions();
        }
      }
    } else {
      if (!sessionId) {
        sessionId = createLocalSession();
      }
      addLocalMessage(sessionId, { role: "user", content });

      const session = localSessions.find((s) => s.id === sessionId);
      if (session && session.messages.length === 0) {
        updateLocalSessionTitle(
          sessionId,
          content.slice(0, 30) + (content.length > 30 ? "..." : "")
        );
      }
    }

    // Send to API
    await append({ role: "user", content });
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

        <MessageList
          messages={messages.map((m: AIMessage) => ({
            id: m.id,
            role: m.role as "user" | "assistant" | "system",
            content: m.content,
          }))}
          isLoading={isLoading}
        />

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
