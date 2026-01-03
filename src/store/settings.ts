import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface SettingsState {
  apiKey: string;
  baseUrl: string;
  model: string;
  systemPrompt: string;
  isChaosMode: boolean;
  setApiKey: (key: string) => void;
  setBaseUrl: (url: string) => void;
  setModel: (model: string) => void;
  setSystemPrompt: (prompt: string) => void;
  setIsChaosMode: (enabled: boolean) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      apiKey: "",
      baseUrl: "https://api.siliconflow.cn/v1",
      model: "deepseek-ai/DeepSeek-V3",
      systemPrompt: "You are a helpful assistant.",
      isChaosMode: false,
      setApiKey: (key) => set({ apiKey: key }),
      setBaseUrl: (url) => set({ baseUrl: url }),
      setModel: (model) => set({ model: model }),
      setSystemPrompt: (prompt) => set({ systemPrompt: prompt }),
      setIsChaosMode: (enabled) => set({ isChaosMode: enabled }),
    }),
    {
      name: "chaos-chat-settings",
      partialize: (state) => ({
        apiKey: state.apiKey,
        baseUrl: state.baseUrl,
        model: state.model,
        systemPrompt: state.systemPrompt,
      }),
    }
  )
);
