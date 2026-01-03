"use server";

import { createClient } from "./server";

export interface DbChat {
  id: string;
  user_id: string;
  title: string;
  messages: Array<{
    id: string;
    role: "user" | "assistant" | "system";
    content: string;
    createdAt: string;
  }>;
  created_at: string;
  updated_at: string;
}

export interface DbPrompt {
  id: string;
  user_id: string;
  title: string;
  content: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

// Chat operations
export async function getChats(): Promise<DbChat[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("chats")
    .select("*")
    .order("updated_at", { ascending: false });

  if (error) {
    console.error("Error fetching chats:", error);
    return [];
  }

  return data || [];
}

export async function getChat(id: string): Promise<DbChat | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("chats")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    console.error("Error fetching chat:", error);
    return null;
  }

  return data;
}

export async function createChat(
  title: string,
  messages: DbChat["messages"] = []
): Promise<DbChat | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    console.error("User not authenticated");
    return null;
  }

  const { data, error } = await supabase
    .from("chats")
    .insert({
      user_id: user.id,
      title,
      messages,
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating chat:", error);
    return null;
  }

  return data;
}

export async function updateChat(
  id: string,
  updates: Partial<Pick<DbChat, "title" | "messages">>
): Promise<DbChat | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("chats")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Error updating chat:", error);
    return null;
  }

  return data;
}

export async function deleteChat(id: string): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase.from("chats").delete().eq("id", id);

  if (error) {
    console.error("Error deleting chat:", error);
    return false;
  }

  return true;
}

// Prompt operations
export async function getPrompts(): Promise<DbPrompt[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("prompts")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching prompts:", error);
    return [];
  }

  return data || [];
}

export async function createPrompt(
  title: string,
  content: string,
  isDefault: boolean = false
): Promise<DbPrompt | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    console.error("User not authenticated");
    return null;
  }

  // If setting as default, unset other defaults first
  if (isDefault) {
    await supabase
      .from("prompts")
      .update({ is_default: false })
      .eq("user_id", user.id);
  }

  const { data, error } = await supabase
    .from("prompts")
    .insert({
      user_id: user.id,
      title,
      content,
      is_default: isDefault,
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating prompt:", error);
    return null;
  }

  return data;
}

export async function updatePrompt(
  id: string,
  updates: Partial<Pick<DbPrompt, "title" | "content" | "is_default">>
): Promise<DbPrompt | null> {
  const supabase = await createClient();

  // If setting as default, unset other defaults first
  if (updates.is_default) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      await supabase
        .from("prompts")
        .update({ is_default: false })
        .eq("user_id", user.id);
    }
  }

  const { data, error } = await supabase
    .from("prompts")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Error updating prompt:", error);
    return null;
  }

  return data;
}

export async function deletePrompt(id: string): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase.from("prompts").delete().eq("id", id);

  if (error) {
    console.error("Error deleting prompt:", error);
    return false;
  }

  return true;
}

// Auth helper
export async function getCurrentUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  return user;
}
