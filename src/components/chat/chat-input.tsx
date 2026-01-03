"use client";

import { useState, useRef, useEffect, FormEvent, KeyboardEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Zap } from "lucide-react";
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
                "transition-all duration-300",
                isChaosMode && "data-[state=checked]:bg-red-600"
              )}
            />
            <Label
              htmlFor="chaos-mode"
              className={cn(
                "text-sm cursor-pointer transition-colors duration-300 flex items-center gap-1.5",
                isChaosMode ? "text-red-500" : "text-muted-foreground"
              )}
            >
              <Zap className={cn("h-3.5 w-3.5", isChaosMode && "animate-pulse")} />
              Chaos Mode
            </Label>
          </div>
          <AnimatePresence>
            {isChaosMode && (
              <motion.span
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="text-xs px-2 py-0.5 rounded-full bg-red-500/10 text-red-500 border border-red-500/20"
              >
                Active
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="relative">
          <motion.div
            animate={isChaosMode ? {
              boxShadow: [
                "0 0 0 1px rgba(239, 68, 68, 0.3)",
                "0 0 20px 2px rgba(239, 68, 68, 0.2)",
                "0 0 0 1px rgba(239, 68, 68, 0.3)",
              ],
            } : {
              boxShadow: "0 0 0 0px transparent",
            }}
            transition={{
              duration: 2,
              repeat: isChaosMode ? Infinity : 0,
              ease: "easeInOut",
            }}
            className="rounded-md"
          >
            <Textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={isChaosMode ? "Enter chaos mode prompt..." : "Send a message..."}
              disabled={isLoading}
              rows={1}
              className={cn(
                "pr-12 min-h-[44px] max-h-[200px] transition-all duration-300",
                isChaosMode && "border-red-500/50 focus-visible:ring-red-500/50"
              )}
            />
          </motion.div>
          <motion.div
            className="absolute right-2 bottom-2"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Button
              type="submit"
              size="icon"
              disabled={!input.trim() || isLoading}
              className={cn(
                "h-8 w-8 transition-all duration-300",
                isChaosMode 
                  ? "bg-gradient-to-r from-red-600 to-purple-600 hover:from-red-500 hover:to-purple-500 shadow-lg shadow-red-500/25"
                  : ""
              )}
            >
              <Send className="h-4 w-4" />
            </Button>
          </motion.div>
        </form>

        <p className="text-xs text-muted-foreground text-center">
          Press Enter to send, Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}
