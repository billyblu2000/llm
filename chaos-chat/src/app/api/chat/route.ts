import { createOpenAI } from "@ai-sdk/openai";
import { streamText, CoreMessage } from "ai";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const {
      messages,
      apiKey,
      baseUrl,
      model,
      systemPrompt,
      chaosMode,
    }: {
      messages: CoreMessage[];
      apiKey: string;
      baseUrl: string;
      model: string;
      systemPrompt?: string;
      chaosMode?: boolean;
    } = await req.json();

    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "API Key is required" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const openai = createOpenAI({
      apiKey,
      baseURL: baseUrl || "https://api.siliconflow.cn/v1",
    });

    // Prepare system prompt
    let finalSystemPrompt = systemPrompt || "You are a helpful assistant.";
    
    // Chaos mode logic will be added in Phase 3
    if (chaosMode) {
      // Placeholder for chaos mode system prompt
      finalSystemPrompt = `You are now in Chaos Mode. You should respond more freely and creatively. ${finalSystemPrompt}`;
    }

    // Build messages array with system prompt
    const finalMessages: CoreMessage[] = [
      { role: "system", content: finalSystemPrompt },
      ...messages,
    ];

    const result = streamText({
      model: openai(model || "deepseek-ai/DeepSeek-V3"),
      messages: finalMessages,
    });

    return result.toDataStreamResponse();
  } catch (error) {
    console.error("Chat API error:", error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : "An error occurred" 
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
