"use client";

import { useState, useRef, useEffect, FormEvent, KeyboardEvent } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface ChatInputProps {
  onSubmit: (message: string) => void;
  isLoading?: boolean;
  isChaosMode?: boolean;
  onChaosModeChange?: (enabled: boolean) => void;
}

export function ChatInput({
  onSubmit,
  isLoading,
  isChaosMode = false,
  onChaosModeChange,
}: ChatInputProps) {
  const [input, setInput] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      onSubmit(input.trim());
      setInput("");
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="border-t border-border bg-background p-4">
      <div className="max-w-3xl mx-auto space-y-3">
        {/* Chaos Mode Toggle */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Switch
              id="chaos-mode"
              checked={isChaosMode}
              onCheckedChange={onChaosModeChange}
              className={cn(
                isChaosMode && "data-[state=checked]:bg-red-600"
              )}
            />
            <Label
              htmlFor="chaos-mode"
              className={cn(
                "text-sm cursor-pointer transition-colors",
                isChaosMode ? "text-red-500" : "text-muted-foreground"
              )}
            >
              Chaos Mode
            </Label>
          </div>
          {isChaosMode && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/10 text-red-500 border border-red-500/20">
              Active
            </span>
          )}
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="relative">
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isChaosMode ? "Enter chaos mode prompt..." : "Send a message..."}
            disabled={isLoading}
            rows={1}
            className={cn(
              "pr-12 min-h-[44px] max-h-[200px] transition-all duration-200",
              isChaosMode && "ring-1 ring-red-500/50 focus-visible:ring-red-500 border-red-500/30"
            )}
          />
          <Button
            type="submit"
            size="icon"
            disabled={!input.trim() || isLoading}
            className={cn(
              "absolute right-2 bottom-2 h-8 w-8 transition-all",
              isChaosMode && "bg-gradient-to-r from-red-600 to-purple-600 hover:from-red-500 hover:to-purple-500"
            )}
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>

        <p className="text-xs text-muted-foreground text-center">
          Press Enter to send, Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}
