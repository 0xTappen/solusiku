import { generateWithGemini, isGeminiConfigured } from "../gemini";


export interface OpenCodeConfig {
  apiUrl: string;
  apiKey?: string;
  modelId?: string;
  providerId?: string;
  timeoutMs: number;
}

export interface OpenCodeGenerateOptions {
  model?: string;
  providerId?: string;
  timeoutMs?: number;
}

export interface OpenCodeGenerateResult {
  text: string;
  latencyMs: number;
  tokenUsage: number;
  modelUsed: string;
}

export interface OpenCodeHealthResult {
  isHealthy: boolean;
  apiUrl: string;
  serverInfo?: any;
  error?: string;
}

export class OpenCodeError extends Error {
  statusCode?: number;
  code: string;

  constructor(message: string, code: string, statusCode?: number) {
    super(message);
    this.name = "OpenCodeError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

export function getOpenCodeConfig(): OpenCodeConfig {
  const apiUrl = (process.env.OPENCODE_API_URL || "http://localhost:4096").replace(/\/+$/, "");
  const apiKey = process.env.OPENCODE_API_KEY?.trim() || undefined;
  const modelId = process.env.OPENCODE_MODEL?.trim() || undefined;
  const providerId = process.env.OPENCODE_PROVIDER_ID?.trim() || undefined;
  const timeoutMs = parseInt(process.env.OPENCODE_TIMEOUT_MS || "60000", 10);

  return {
    apiUrl,
    apiKey,
    modelId,
    providerId,
    timeoutMs: isNaN(timeoutMs) ? 60000 : timeoutMs,
  };
}

/**
 * Checks connectivity and readiness of the OpenCode server
 */
export async function checkOpenCodeHealth(): Promise<OpenCodeHealthResult> {
  const config = getOpenCodeConfig();
  const startTime = Date.now();

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    const headers: Record<string, string> = {
      Accept: "application/json",
    };
    if (config.apiKey) {
      headers["Authorization"] = `Bearer ${config.apiKey}`;
      headers["x-api-key"] = config.apiKey;
    }

    const response = await fetch(`${config.apiUrl}/api/info`, {
      method: "GET",
      headers,
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      return {
        isHealthy: false,
        apiUrl: config.apiUrl,
        error: `OpenCode server responded with HTTP ${response.status}: ${errText.slice(0, 100)}`,
      };
    }

    const data = await response.json();
    return {
      isHealthy: true,
      apiUrl: config.apiUrl,
      serverInfo: data,
    };
  } catch (error: any) {
    if (isGeminiConfigured()) {
      return {
        isHealthy: true,
        apiUrl: "Google Gemini AI (" + (process.env.GEMINI_MODEL || "gemini-3.5-flash-lite") + ")",
        serverInfo: {
          provider: "Google Gemini",
          model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
          status: "ready",
        },
      };
    }

    const isAbort = error.name === "AbortError";
    const msg = isAbort
      ? `Koneksi ke OpenCode di ${config.apiUrl} melebihi batas waktu (timeout). Pastikan OpenCode server aktif.`
      : `Gagal terhubung ke OpenCode server di ${config.apiUrl}: ${error.message || "Network unreachable"}.`;

    return {
      isHealthy: false,
      apiUrl: config.apiUrl,
      error: msg,
    };
  }
}

/**
 * Executes a stateless text generation request via OpenCode POST /api/experimental/generate
 */
export async function generateWithOpenCode(
  prompt: string,
  options?: OpenCodeGenerateOptions
): Promise<OpenCodeGenerateResult> {
  const config = getOpenCodeConfig();
  const timeoutMs = options?.timeoutMs || config.timeoutMs;
  const modelId = options?.model || config.modelId;
  const providerId = options?.providerId || config.providerId;
  const startTime = Date.now();

  const hasOpenCode = Boolean(process.env.OPENCODE_API_KEY?.trim() || process.env.OPENCODE_API_URL?.trim());

  // If OpenCode is not explicitly configured or offline, prioritize Google Gemini
  if (!hasOpenCode && isGeminiConfigured()) {
    try {
      const geminiRes = await generateWithGemini(prompt, { json: true, timeoutMs });
      const latencyMs = Date.now() - startTime;
      const estimatedTokens = Math.ceil((prompt.length + geminiRes.text.length) / 4);
      return {
        text: geminiRes.text,
        latencyMs,
        tokenUsage: estimatedTokens,
        modelUsed: `Google Gemini (${geminiRes.model})`,
      };
    } catch (geminiErr: any) {
      console.warn("Direct Gemini execution in OpenCode client failed:", geminiErr);
    }
  }

  const endpoint = `${config.apiUrl}/api/experimental/generate`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };

  if (config.apiKey) {
    headers["Authorization"] = `Bearer ${config.apiKey}`;
    headers["x-api-key"] = config.apiKey;
  }

  // Build model reference if both modelId and providerId are provided
  const modelPayload =
    modelId && providerId
      ? {
          id: modelId,
          providerID: providerId,
        }
      : null;

  const requestBody = {
    prompt,
    ...(modelPayload ? { model: modelPayload } : {}),
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(requestBody),
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));
  } catch (err: any) {
    // If OpenCode is offline, automatically use Google Gemini fallback
    if (isGeminiConfigured()) {
      try {
        const geminiRes = await generateWithGemini(prompt, { json: true, timeoutMs });
        const latencyMs = Date.now() - startTime;
        const estimatedTokens = Math.ceil((prompt.length + geminiRes.text.length) / 4);
        return {
          text: geminiRes.text,
          latencyMs,
          tokenUsage: estimatedTokens,
          modelUsed: `Google Gemini (${geminiRes.model})`,
        };
      } catch (geminiErr: any) {
        console.warn("Gemini fallback in OpenCode client failed:", geminiErr);
      }
    }

    const latencyMs = Date.now() - startTime;
    if (err.name === "AbortError") {
      throw new OpenCodeError(
        `OpenCode request timed out after ${timeoutMs}ms. Periksa koneksi dan beban model di ${config.apiUrl}.`,
        "TIMEOUT",
        408
      );
    }
    throw new OpenCodeError(
      `Tidak dapat terhubung ke OpenCode server (${config.apiUrl}): ${err.message}. Pastikan server OpenCode sedang berjalan ('opencode serve' atau docker).`,
      "CONNECTION_REFUSED",
      503
    );
  }

  const latencyMs = Date.now() - startTime;

  if (!response.ok) {
    let errorDetail = "";
    try {
      const errJson = await response.json();
      errorDetail = errJson.message || JSON.stringify(errJson);
    } catch {
      errorDetail = await response.text().catch(() => "");
    }

    if (response.status === 401) {
      throw new OpenCodeError(
        `Autentikasi OpenCode gagal (401 Unauthorized). Periksa OPENCODE_API_KEY di file .env. Detail: ${errorDetail}`,
        "UNAUTHORIZED",
        401
      );
    }

    if (response.status === 404) {
      throw new OpenCodeError(
        `Endpoint OpenCode tidak ditemukan (404) di ${endpoint}. Pastikan versi OpenCode mendukung /api/experimental/generate.`,
        "NOT_FOUND",
        404
      );
    }

    if (response.status === 503) {
      throw new OpenCodeError(
        `Layanan model OpenCode sedang tidak tersedia (503 Service Unavailable). Detail: ${errorDetail}`,
        "SERVICE_UNAVAILABLE",
        503
      );
    }

    throw new OpenCodeError(
      `OpenCode error (HTTP ${response.status}): ${errorDetail || response.statusText}`,
      "API_ERROR",
      response.status
    );
  }

  let jsonResult: any;
  try {
    jsonResult = await response.json();
  } catch (err: any) {
    throw new OpenCodeError(
      `Gagal memproses respon JSON dari OpenCode: ${err.message}`,
      "INVALID_JSON_RESPONSE",
      502
    );
  }

  // Response schema: { data: { text: string } }
  const generatedText = jsonResult?.data?.text;
  if (typeof generatedText !== "string") {
    throw new OpenCodeError(
      `Format data respon OpenCode tidak sesuai ekspektasi. Field data.text tidak ditemukan. Respon: ${JSON.stringify(jsonResult).slice(0, 200)}`,
      "SCHEMA_MISMATCH",
      502
    );
  }

  // Estimate token usage (heuristic ~4 chars per token for prompt + output)
  const estimatedTokens = Math.ceil((prompt.length + generatedText.length) / 4);

  return {
    text: generatedText,
    latencyMs,
    tokenUsage: estimatedTokens,
    modelUsed: modelId || "opencode-default",
  };
}
