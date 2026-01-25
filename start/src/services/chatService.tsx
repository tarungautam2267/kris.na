// This interface is used for type safety in chat components
// interface ChatMessage {
//   id: number;
//   text: string;
//   sender: string;
// }

// Fallback text for AI responses
const DEFAULT_AI_RESPONSE = "I'm Kris.na, your health coaching companion focused on body esteem and wellness.";

interface ChatResponse {
  text_response?: {
    message: {
      content: string;
    };
  };
  audio_info?: {
    audio_url: string;
    session_id?: string;
    chunk_path?: string;
  };
}

export class ChatService {
  private static instance: ChatService;
  private baseUrl = process.env.REACT_APP_API_BASE_URL || "http://127.0.0.1:9000";

  private constructor() {}

  public static getInstance(): ChatService {
    if (!ChatService.instance) {
      ChatService.instance = new ChatService();
    }
    return ChatService.instance;
  }

  // Helper method to clean AI response text
  private cleanResponseText(text: string): string {
    if (!text) return "";
    
    // Remove any 'undefined' strings that might have been concatenated
    text = text.replace(/undefined/g, '').trim();
    
    // Fix common text issues from AI responses
    // If text starts with lowercase and appears to be missing "I"
    if (text.match(/^am\s/i)) {
      text = 'I ' + text;
    } else if (text.match(/^m\s/i)) {
      text = 'I a' + text.substring(1);
    }
    
    // Remove any trailing "undefined" or extra spaces
    text = text.replace(/\s*undefined\s*$/g, '').trim();
    
    // Remove any leading/trailing quotes that might cause issues
    text = text.replace(/^["']|["']$/g, '').trim();
    
    return text;
  }

  // Unified method to send message with optional audio generation
  async sendMessage(message: string, id: string = "newuser", includeAudio: boolean = false): Promise<{ text: string; audioUrl?: string; conversationHistory?: Array<{role: string, content: string}> }> {
    try {
      // Load conversation history from localStorage for anonymous users
      let conversationHistory: Array<{role: string, content: string}> = [];
      if (id === "newuser" && typeof window !== 'undefined') {
        try {
          const stored = localStorage.getItem('krisna_anonymous_history');
          if (stored) {
            conversationHistory = JSON.parse(stored);
            console.log('[ChatService] Loaded history from localStorage:', conversationHistory.length, 'messages');
          }
        } catch (e) {
          console.error('[ChatService] Failed to load history from localStorage:', e);
        }
      }

      const response = await fetch(`${this.baseUrl}/fetch-data`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          data: message,
          user_id: id,
          include_audio: includeAudio, // New parameter to control audio generation
          conversation_history: conversationHistory.length > 0 ? conversationHistory : undefined,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      const result: ChatResponse = await response.json();
      console.log("API Response:", result);

      let text = DEFAULT_AI_RESPONSE;
      let audioUrl: string | undefined = undefined;

      // Extract the AI response text
      if (result.text_response && result.text_response.message) {
        text = result.text_response.message.content || "";
        text = this.cleanResponseText(text);
      }

      // Extract audio URL if available (only when includeAudio was true)
      if (includeAudio && result.audio_info) {
        if (result.audio_info.audio_url) {
          audioUrl = `${this.baseUrl}${result.audio_info.audio_url}`;
        } else if (result.audio_info.chunk_path) {
          audioUrl = `${this.baseUrl}/audio/${result.audio_info.chunk_path}`;
        }
      }

      // Update localStorage with new conversation for anonymous users
      if (id === "newuser" && typeof window !== 'undefined') {
        try {
          conversationHistory.push({ role: "user", content: message });
          conversationHistory.push({ role: "assistant", content: text });
          localStorage.setItem('krisna_anonymous_history', JSON.stringify(conversationHistory));
          console.log('[ChatService] Updated localStorage with new messages');
        } catch (e) {
          console.error('[ChatService] Failed to update localStorage:', e);
        }
      }

      return { text, audioUrl, conversationHistory };
    } catch (error) {
      console.error("Error in ChatService:", error);
      return { 
        text: "I'm sorry, I'm having trouble responding right now. Please try again.",
        audioUrl: undefined 
      };
    }
  }

  // Legacy method for backward compatibility (text-only)
  async sendMessageTextOnly(message: string, id: string = "newuser"): Promise<string> {
    const result = await this.sendMessage(message, id, false);
    return result.text;
  }

  // Legacy method for backward compatibility (voice with audio)
  async sendMessageForVoice(message: string, id: string = "newuser"): Promise<{ text: string; audioUrl?: string }> {
    return this.sendMessage(message, id, true);
  }

  async sendAudioMessage(audioBlob: Blob): Promise<string> {
    try {
      const formData = new FormData();
      formData.append(
        "file",
        new File([audioBlob], "recording.webm", { type: "audio/webm" })
      );

      const response = await fetch(`${this.baseUrl}/fetch-data`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      const result: ChatResponse = await response.json();
      console.log("Audio API Response:", result);

      // Extract the AI response text
      if (result.text_response && result.text_response.message) {
        return result.text_response.message.content;
      }

      // Fallback response if structure is different
      return DEFAULT_AI_RESPONSE;
    } catch (error) {
      console.error("Error in ChatService (Audio):", error);
      // Return a fallback response on error
      return "I'm sorry, I'm having trouble processing your audio right now. Please try again.";
    }
  }

  // Method to handle different response types if needed in the future
  async sendMessageWithFullResponse(message: string): Promise<ChatResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/fetch-data`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          data: message,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      const result: ChatResponse = await response.json();
      return result;
    } catch (error) {
      console.error("Error in ChatService (Full Response):", error);
      throw error;
    }
  }
}
