export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: string;
}

export interface ChatCompletionRequest {
  messages: Pick<ChatMessage, "role" | "content">[];
}

export interface ChatCompletionResponse {
  content: string;
}
