"use client";

import { useState } from "react";
import { Sidebar, ChatSession } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { MessageList, Message } from "@/components/chat/message-list";
import { ChatInput } from "@/components/chat/chat-input";
import { Toaster } from "@/components/ui/sonner";

const AVAILABLE_MODELS = [
  "deepseek-chat",
  "deepseek-coder",
  "Qwen/Qwen2.5-72B-Instruct",
  "gpt-4o-mini",
];

export default function Home() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentModel, setCurrentModel] = useState(AVAILABLE_MODELS[0]);
  const [isLoading, setIsLoading] = useState(false);
  const [isChaosMode, setIsChaosMode] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const handleNewChat = () => {
    const newSession: ChatSession = {
      id: Date.now().toString(),
      title: "New Chat",
      createdAt: new Date(),
    };
    setSessions((prev) => [newSession, ...prev]);
    setCurrentSessionId(newSession.id);
    setMessages([]);
  };

  const handleSelectSession = (id: string) => {
    setCurrentSessionId(id);
    // TODO: Load messages from storage
    setMessages([]);
  };

  const handleDeleteSession = (id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
    if (currentSessionId === id) {
      setCurrentSessionId(null);
      setMessages([]);
    }
  };

  const handleSendMessage = async (content: string) => {
    if (!currentSessionId) {
      handleNewChat();
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content,
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    // Simulate AI response for now (will be replaced with actual API call)
    setTimeout(() => {
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: isChaosMode 
          ? "好的，混沌模式已开启。我将以更加自由的方式回应你的问题。请问你想了解什么？"
          : "Hello! I'm ChaosChat. How can I help you today?",
      };
      setMessages((prev) => [...prev, aiMessage]);
      setIsLoading(false);

      // Update session title based on first message
      if (messages.length === 0) {
        setSessions((prev) =>
          prev.map((s) =>
            s.id === currentSessionId
              ? { ...s, title: content.slice(0, 30) + (content.length > 30 ? "..." : "") }
              : s
          )
        );
      }
    }, 1000);
  };

  return (
    <div className="h-screen flex">
      <Sidebar
        sessions={sessions}
        currentSessionId={currentSessionId}
        onNewChat={handleNewChat}
        onSelectSession={handleSelectSession}
        onDeleteSession={handleDeleteSession}
      />

      <main className="flex-1 flex flex-col min-w-0">
        <Header
          currentModel={currentModel}
          availableModels={AVAILABLE_MODELS}
          onModelChange={setCurrentModel}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        <MessageList messages={messages} isLoading={isLoading} />

        <ChatInput
          onSubmit={handleSendMessage}
          isLoading={isLoading}
          isChaosMode={isChaosMode}
          onChaosModeChange={setIsChaosMode}
        />
      </main>

      <Toaster position="top-right" />
    </div>
  );
}
