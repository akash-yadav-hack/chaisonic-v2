import { useState } from "react";
import { toast } from "sonner";

interface GenerateAIParams {
  threadId: string;
  subject?: string;
  snippet: string;
  body?: string;
}

interface AIGenerated {
  summary: string;
  draft: string;
  replies: string[];
  priority: string;
}

export function useGenerateAI() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateAI = async (params: GenerateAIParams): Promise<AIGenerated | null> => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/mail/threads/ai-generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(params),
      });

      if (!response.ok) {
        throw new Error("Failed to generate AI content");
      }

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || "Unknown error occurred");
      }

      toast.success("AI content generated successfully");
      return result.data;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setError(message);
      toast.error(message);
      return null;
    } finally {
      setLoading(false);
    }
  };

  return { generateAI, loading, error };
}
