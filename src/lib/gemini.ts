/**
 * Official Google Gemini AI Client for Solusiku
 * Supports fast, economical flash-lite models with structured JSON generation
 */

export interface GeminiGenerateOptions {
  model?: string;
  json?: boolean;
  systemInstruction?: string;
  temperature?: number;
  timeoutMs?: number;
}

export interface GeminiGenerateResult {
  text: string;
  model: string;
}

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key.length > 10);
}

export function getGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
}

/**
 * Generate text or structured JSON with Google Gemini API
 */
export async function generateWithGemini(
  prompt: string,
  options?: GeminiGenerateOptions
): Promise<GeminiGenerateResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY tidak dikonfigurasi di file .env");
  }

  const model = options?.model || getGeminiModel();
  const timeoutMs = options?.timeoutMs || 45000;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const requestPayload: any = {
    contents: [
      {
        role: "user",
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      temperature: options?.temperature ?? 0.7,
      ...(options?.json ? { responseMimeType: "application/json" } : {}),
    },
  };

  if (options?.systemInstruction) {
    requestPayload.systemInstruction = {
      parts: [{ text: options.systemInstruction }],
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify(requestPayload),
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));

    if (!response.ok) {
      const errText = await response.text();
      let errorMsg = `Gemini API error (HTTP ${response.status})`;
      try {
        const errJson = JSON.parse(errText);
        if (errJson.error?.message) {
          errorMsg += `: ${errJson.error.message}`;
        }
      } catch {
        errorMsg += `: ${errText.slice(0, 200)}`;
      }
      throw new Error(errorMsg);
    }

    const data = await response.json();
    const candidate = data.candidates?.[0];
    const textPart = candidate?.content?.parts?.[0]?.text;

    if (!textPart) {
      throw new Error("Gemini API tidak mengembalikan konten teks yang valid");
    }

    return {
      text: textPart.trim(),
      model,
    };
  } catch (err: any) {
    if (err.name === "AbortError") {
      throw new Error(`Permintaan ke Gemini API timed out setelah ${timeoutMs}ms.`);
    }
    throw err;
  }
}

export interface ChatMessage {
  role: "user" | "assistant" | "model" | "system";
  content: string;
}

/**
 * Multi-turn chat generation with Google Gemini API
 */
export async function generateChatWithGemini(
  messages: ChatMessage[],
  options?: GeminiGenerateOptions
): Promise<GeminiGenerateResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY tidak dikonfigurasi di file .env");
  }

  const model = options?.model || getGeminiModel();
  const timeoutMs = options?.timeoutMs || 45000;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const systemMessages = messages.filter((m) => m.role === "system");
  const nonSystemMessages = messages.filter((m) => m.role !== "system");

  const combinedSystemInstruction = [
    options?.systemInstruction,
    ...systemMessages.map((m) => m.content),
  ]
    .filter(Boolean)
    .join("\n\n");

  const contents = (nonSystemMessages.length > 0 ? nonSystemMessages : [{ role: "user", content: "Halo" }]).map(
    (m) => ({
      role: m.role === "assistant" || m.role === "model" ? "model" : "user",
      parts: [{ text: m.content }],
    })
  );

  const requestPayload: any = {
    contents,
    generationConfig: {
      temperature: options?.temperature ?? 0.7,
      ...(options?.json ? { responseMimeType: "application/json" } : {}),
    },
  };

  if (combinedSystemInstruction) {
    requestPayload.systemInstruction = {
      parts: [{ text: combinedSystemInstruction }],
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify(requestPayload),
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));

    if (!response.ok) {
      const errText = await response.text();
      let errorMsg = `Gemini API error (HTTP ${response.status})`;
      try {
        const errJson = JSON.parse(errText);
        if (errJson.error?.message) {
          errorMsg += `: ${errJson.error.message}`;
        }
      } catch {
        errorMsg += `: ${errText.slice(0, 200)}`;
      }
      throw new Error(errorMsg);
    }

    const data = await response.json();
    const candidate = data.candidates?.[0];
    const textPart = candidate?.content?.parts?.[0]?.text;

    if (!textPart) {
      throw new Error("Gemini API tidak mengembalikan konten teks yang valid");
    }

    return {
      text: textPart.trim(),
      model,
    };
  } catch (err: any) {
    if (err.name === "AbortError") {
      throw new Error(`Permintaan ke Gemini API timed out setelah ${timeoutMs}ms.`);
    }
    throw err;
  }
}

