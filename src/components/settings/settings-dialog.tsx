"use client";

import { useState, useEffect, useCallback } from "react";
import { Eye, EyeOff, Plus, Trash2, Star, StarOff, Save } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useSettingsStore } from "@/store/settings";
import { useAuth } from "@/hooks/use-auth";
import {
  getPrompts,
  createPrompt,
  updatePrompt,
  deletePrompt,
  DbPrompt,
} from "@/lib/supabase/database";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type Tab = "general" | "prompts";

export function SettingsDialog({ open, onOpenChange }: SettingsDialogProps) {
  const { user } = useAuth();
  const {
    apiKey,
    baseUrl,
    model,
    systemPrompt,
    setApiKey,
    setBaseUrl,
    setModel,
    setSystemPrompt,
  } = useSettingsStore();

  const [activeTab, setActiveTab] = useState<Tab>("general");
  const [localApiKey, setLocalApiKey] = useState(apiKey);
  const [localBaseUrl, setLocalBaseUrl] = useState(baseUrl);
  const [localModel, setLocalModel] = useState(model);
  const [localSystemPrompt, setLocalSystemPrompt] = useState(systemPrompt);
  const [showApiKey, setShowApiKey] = useState(false);

  // Prompts state
  const [prompts, setPrompts] = useState<DbPrompt[]>([]);
  const [selectedPromptId, setSelectedPromptId] = useState<string | null>(null);
  const [newPromptTitle, setNewPromptTitle] = useState("");
  const [newPromptContent, setNewPromptContent] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const loadPrompts = useCallback(async () => {
    if (!user) return;
    const data = await getPrompts();
    setPrompts(data);
  }, [user]);

  useEffect(() => {
    if (open) {
      setLocalApiKey(apiKey);
      setLocalBaseUrl(baseUrl);
      setLocalModel(model);
      setLocalSystemPrompt(systemPrompt);
      if (user) {
        loadPrompts();
      }
    }
  }, [open, apiKey, baseUrl, model, systemPrompt, user, loadPrompts]);

  const handleSave = () => {
    setApiKey(localApiKey);
    setBaseUrl(localBaseUrl);
    setModel(localModel);
    setSystemPrompt(localSystemPrompt);
    toast.success("Settings saved successfully");
    onOpenChange(false);
  };

  const handleCreatePrompt = async () => {
    if (!newPromptTitle.trim() || !newPromptContent.trim()) {
      toast.error("Please fill in both title and content");
      return;
    }
    const prompt = await createPrompt(newPromptTitle, newPromptContent);
    if (prompt) {
      toast.success("Prompt created");
      setNewPromptTitle("");
      setNewPromptContent("");
      setIsCreating(false);
      await loadPrompts();
    } else {
      toast.error("Failed to create prompt");
    }
  };

  const handleUpdatePrompt = async (id: string, updates: Partial<Pick<DbPrompt, "title" | "content" | "is_default">>) => {
    const result = await updatePrompt(id, updates);
    if (result) {
      toast.success("Prompt updated");
      await loadPrompts();
    } else {
      toast.error("Failed to update prompt");
    }
  };

  const handleDeletePrompt = async (id: string) => {
    const result = await deletePrompt(id);
    if (result) {
      toast.success("Prompt deleted");
      if (selectedPromptId === id) {
        setSelectedPromptId(null);
      }
      await loadPrompts();
    } else {
      toast.error("Failed to delete prompt");
    }
  };

  const handleUsePrompt = (content: string) => {
    setLocalSystemPrompt(content);
    setActiveTab("general");
    toast.success("Prompt applied to System Prompt");
  };

  const selectedPrompt = prompts.find((p) => p.id === selectedPromptId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
          <DialogDescription>
            Configure your API connection and manage prompts.
          </DialogDescription>
        </DialogHeader>

        {/* Tabs */}
        <div className="flex border-b border-border">
          <button
            className={cn(
              "px-4 py-2 text-sm font-medium transition-colors",
              activeTab === "general"
                ? "border-b-2 border-primary text-primary"
                : "text-muted-foreground hover:text-foreground"
            )}
            onClick={() => setActiveTab("general")}
          >
            General
          </button>
          <button
            className={cn(
              "px-4 py-2 text-sm font-medium transition-colors",
              activeTab === "prompts"
                ? "border-b-2 border-primary text-primary"
                : "text-muted-foreground hover:text-foreground"
            )}
            onClick={() => setActiveTab("prompts")}
          >
            Prompts {user ? "" : "(Sign in required)"}
          </button>
        </div>

        <div className="flex-1 overflow-hidden">
          {activeTab === "general" ? (
            <ScrollArea className="h-[400px] pr-4">
              <div className="space-y-4 py-4">
                {/* API Key */}
                <div className="space-y-2">
                  <Label htmlFor="apiKey">API Key</Label>
                  <div className="relative">
                    <Input
                      id="apiKey"
                      type={showApiKey ? "text" : "password"}
                      value={localApiKey}
                      onChange={(e) => setLocalApiKey(e.target.value)}
                      placeholder="sk-..."
                      className="pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
                      onClick={() => setShowApiKey(!showApiKey)}
                    >
                      {showApiKey ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Your API key is stored locally and never sent to our servers.
                  </p>
                </div>

                {/* Base URL */}
                <div className="space-y-2">
                  <Label htmlFor="baseUrl">Base URL</Label>
                  <Input
                    id="baseUrl"
                    type="text"
                    value={localBaseUrl}
                    onChange={(e) => setLocalBaseUrl(e.target.value)}
                    placeholder="https://api.siliconflow.cn/v1"
                  />
                  <p className="text-xs text-muted-foreground">
                    API endpoint URL. Default: SiliconFlow
                  </p>
                </div>

                {/* Model */}
                <div className="space-y-2">
                  <Label htmlFor="model">Model</Label>
                  <Input
                    id="model"
                    type="text"
                    value={localModel}
                    onChange={(e) => setLocalModel(e.target.value)}
                    placeholder="deepseek-ai/DeepSeek-V3"
                  />
                  <p className="text-xs text-muted-foreground">
                    Model name to use for chat completions.
                  </p>
                </div>

                {/* System Prompt */}
                <div className="space-y-2">
                  <Label htmlFor="systemPrompt">System Prompt</Label>
                  <Textarea
                    id="systemPrompt"
                    value={localSystemPrompt}
                    onChange={(e) => setLocalSystemPrompt(e.target.value)}
                    placeholder="You are a helpful assistant."
                    rows={4}
                  />
                  <p className="text-xs text-muted-foreground">
                    Default system prompt for new conversations.
                  </p>
                </div>
              </div>
            </ScrollArea>
          ) : (
            <div className="h-[400px] flex">
              {!user ? (
                <div className="flex-1 flex items-center justify-center text-muted-foreground">
                  Sign in to manage your prompts
                </div>
              ) : (
                <>
                  {/* Prompts list */}
                  <div className="w-48 border-r border-border">
                    <div className="p-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full justify-start gap-2"
                        onClick={() => {
                          setIsCreating(true);
                          setSelectedPromptId(null);
                        }}
                      >
                        <Plus className="h-4 w-4" />
                        New Prompt
                      </Button>
                    </div>
                    <ScrollArea className="h-[340px]">
                      <div className="p-2 space-y-1">
                        {prompts.map((prompt) => (
                          <div
                            key={prompt.id}
                            className={cn(
                              "flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer text-sm",
                              selectedPromptId === prompt.id
                                ? "bg-accent"
                                : "hover:bg-accent/50"
                            )}
                            onClick={() => {
                              setSelectedPromptId(prompt.id);
                              setIsCreating(false);
                            }}
                          >
                            {prompt.is_default && (
                              <Star className="h-3 w-3 text-yellow-500 shrink-0" />
                            )}
                            <span className="truncate flex-1">{prompt.title}</span>
                          </div>
                        ))}
                        {prompts.length === 0 && !isCreating && (
                          <p className="text-xs text-muted-foreground text-center py-4">
                            No prompts yet
                          </p>
                        )}
                      </div>
                    </ScrollArea>
                  </div>

                  {/* Prompt editor */}
                  <div className="flex-1 p-4">
                    {isCreating ? (
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label>Title</Label>
                          <Input
                            value={newPromptTitle}
                            onChange={(e) => setNewPromptTitle(e.target.value)}
                            placeholder="My Prompt"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Content</Label>
                          <Textarea
                            value={newPromptContent}
                            onChange={(e) => setNewPromptContent(e.target.value)}
                            placeholder="You are a helpful assistant..."
                            rows={8}
                          />
                        </div>
                        <div className="flex gap-2">
                          <Button onClick={handleCreatePrompt}>
                            <Save className="h-4 w-4 mr-2" />
                            Create
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => {
                              setIsCreating(false);
                              setNewPromptTitle("");
                              setNewPromptContent("");
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : selectedPrompt ? (
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label>Title</Label>
                          <Input
                            value={selectedPrompt.title}
                            onChange={(e) =>
                              handleUpdatePrompt(selectedPrompt.id, {
                                title: e.target.value,
                              })
                            }
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Content</Label>
                          <Textarea
                            value={selectedPrompt.content}
                            onChange={(e) =>
                              handleUpdatePrompt(selectedPrompt.id, {
                                content: e.target.value,
                              })
                            }
                            rows={8}
                          />
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              handleUpdatePrompt(selectedPrompt.id, {
                                is_default: !selectedPrompt.is_default,
                              })
                            }
                          >
                            {selectedPrompt.is_default ? (
                              <>
                                <StarOff className="h-4 w-4 mr-2" />
                                Unset Default
                              </>
                            ) : (
                              <>
                                <Star className="h-4 w-4 mr-2" />
                                Set as Default
                              </>
                            )}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleUsePrompt(selectedPrompt.content)}
                          >
                            Use This Prompt
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDeletePrompt(selectedPrompt.id)}
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="h-full flex items-center justify-center text-muted-foreground">
                        Select a prompt or create a new one
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t border-border">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave}>Save Changes</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
