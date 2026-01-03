"use client";

import { useState, useEffect } from "react";
import { useChat, Message as AIMessage } from "ai/react";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { MessageList } from "@/components/chat/message-list";
import { ChatInput } from "@/components/chat/chat-input";
import { SettingsDialog } from "@/components/settings/settings-dialog";
import { Toaster } from "@/components/ui/sonner";
import { useSettingsStore } from "@/store/settings";
import { useChatStore, ChatSession } from "@/store/chat";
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

  const { apiKey, baseUrl, model, systemPrompt, isChaosMode, setModel, setIsChaosMode } =
    useSettingsStore();
  const {
    sessions,
    currentSessionId,
    createSession,
    deleteSession,
    setCurrentSession,
    getCurrentSession,
    addMessage,
    updateSessionTitle,
  } = useChatStore();

  const currentSession = getCurrentSession();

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
    onFinish: (message: AIMessage) => {
      if (currentSessionId) {
        addMessage(currentSessionId, {
          role: message.role as "user" | "assistant",
          content: message.content,
        });
      }
    },
  });

  // Hydration fix
  useEffect(() => {
    setMounted(true);
  }, []);

  // Load messages when session changes
  useEffect(() => {
    if (currentSession) {
      setMessages(
        currentSession.messages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
        }))
      );
    } else {
      setMessages([]);
    }
  }, [currentSessionId, setMessages]);

  // Show error toast
  useEffect(() => {
    if (error) {
      toast.error(error.message);
    }
  }, [error]);

  const handleNewChat = () => {
    createSession();
    setMessages([]);
  };

  const handleSelectSession = (id: string) => {
    setCurrentSession(id);
  };

  const handleDeleteSession = (id: string) => {
    deleteSession(id);
    if (currentSessionId === id) {
      setMessages([]);
    }
  };

  const handleSendMessage = async (content: string) => {
    if (!apiKey) {
      toast.error("Please configure your API key in Settings");
      setSettingsOpen(true);
      return;
    }

    let sessionId = currentSessionId;
    if (!sessionId) {
      sessionId = createSession();
    }

    // Add user message to store
    addMessage(sessionId, { role: "user", content });

    // Update title on first message
    const session = sessions.find((s) => s.id === sessionId);
    if (session && session.messages.length === 0) {
      updateSessionTitle(
        sessionId,
        content.slice(0, 30) + (content.length > 30 ? "..." : "")
      );
    }

    // Send to API
    await append({ role: "user", content });
  };

  if (!mounted) {
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  // Convert sessions for sidebar
  const sidebarSessions: ChatSession[] = sessions.map((s) => ({
    id: s.id,
    title: s.title,
    messages: s.messages,
    createdAt: new Date(s.createdAt),
    updatedAt: new Date(s.updatedAt),
  }));

  return (
    <div className="h-screen flex">
      <Sidebar
        sessions={sidebarSessions}
        currentSessionId={currentSessionId}
        onNewChat={handleNewChat}
        onSelectSession={handleSelectSession}
        onDeleteSession={handleDeleteSession}
      />

      <main className="flex-1 flex flex-col min-w-0">
        <Header
          currentModel={model}
          availableModels={AVAILABLE_MODELS}
          onModelChange={setModel}
          onOpenSettings={() => setSettingsOpen(true)}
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
