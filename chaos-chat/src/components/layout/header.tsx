"use client";

import { Settings, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface HeaderProps {
  currentModel: string;
  availableModels: string[];
  onModelChange: (model: string) => void;
  onOpenSettings: () => void;
}

export function Header({
  currentModel,
  availableModels,
  onModelChange,
  onOpenSettings,
}: HeaderProps) {
  return (
    <header className="h-14 border-b border-border flex items-center justify-between px-4 md:px-6 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex items-center gap-4 md:ml-0 ml-10">
        <h1 className="text-lg font-semibold tracking-tight">ChaosChat</h1>
      </div>

      <div className="flex items-center gap-2">
        {/* Model Selector */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="gap-1">
              <span className="hidden sm:inline">{currentModel}</span>
              <span className="sm:hidden">Model</span>
              <ChevronDown className="h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {availableModels.map((model) => (
              <DropdownMenuItem
                key={model}
                onClick={() => onModelChange(model)}
                className={currentModel === model ? "bg-accent" : ""}
              >
                {model}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Settings Button */}
        <Button variant="ghost" size="icon" onClick={onOpenSettings}>
          <Settings className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}
