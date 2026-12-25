import { AppError } from "@/lib/errors";

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_MODELS = [
  "gemini-3.1-flash-lite",
  "gemini-3.5-flash-lite",
  "gemini-flash-lite-latest",
] as const;
const TIMEOUT_MS = 20_000;

export type GeminiContent = {
  role: "user" | "model";
  parts: { text: string }[];
};

export type GeminiOptions = {
  systemInstruction: string;
  contents: GeminiContent[];
  maxOutputTokens?: number;
  temperature?: number;
  jsonMode?: boolean;
  responseSchema?: Record<string, unknown>;
};

function candidateModels(): string[] {
  const override = process.env.GEMINI_MODEL?.trim();
  if (override && /^[a-zA-Z0-9._-]+$/.test(override)) {
    return [override, ...DEFAULT_MODELS.filter((m) => m !== override)];
  }
  return [...DEFAULT_MODELS];
}

function getApiKey(): string {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) {
    throw new AppError("AI Coach is not configured on the server yet.", "CONFLICT");
  }
  return key;
}

type GeminiResponseBody = {
  candidates?: {
    content?: { parts?: { text?: string; thought?: boolean }[] };
    finishReason?: string;
  }[];
  error?: { message?: string; status?: string; code?: number };
};

const RETRYABLE_STATUSES = new Set([404, 429, 500, 502, 503, 504]);

export async function generateWithGemini(opts: GeminiOptions): Promise<string> {
  const apiKey = getApiKey();
  const models = candidateModels();
  const generationConfig: Record<string, unknown> = {
    maxOutputTokens: Math.min(4096, Math.max(64, opts.maxOutputTokens ?? 600)),
    temperature: opts.temperature ?? 0.4,
  };
  if (opts.jsonMode) {
    generationConfig.responseMimeType = "application/json";
    if (opts.responseSchema) generationConfig.responseSchema = opts.responseSchema;
  }

  const payload = JSON.stringify({
    systemInstruction: { parts: [{ text: opts.systemInstruction }] },
    contents: opts.contents,
    generationConfig,
  });

  let sawNotFound = false;
  let sawRateLimit = false;
  let sawTimeout = false;
  let lastStatus: number | null = null;

  for (const model of models) {
    const url = `${GEMINI_BASE}/${encodeURIComponent(model)}:generateContent`;
    let res: Response;
    try {
      res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: payload,
        cache: "no-store",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (err) {
      if (err instanceof Error && err.name === "TimeoutError") {
        sawTimeout = true;
        continue;
      }
      throw new AppError("Could not reach the AI service right now. Check your connection and try again.", "CONFLICT");
    }

    if (res.status === 401 || res.status === 403) {
      throw new AppError("AI service rejected the server API key. Please check server configuration.", "CONFLICT");
    }

    if (RETRYABLE_STATUSES.has(res.status)) {
      lastStatus = res.status;
      if (res.status === 404) sawNotFound = true;
      if (res.status === 429) sawRateLimit = true;
      continue;
    }

    if (!res.ok) {
      lastStatus = res.status;
      throw new AppError(`AI Coach could not complete that request (HTTP ${res.status}). Please try again.`, "CONFLICT");
    }

    let body: GeminiResponseBody;
    try {
      body = (await res.json()) as GeminiResponseBody;
    } catch {
      throw new AppError("Received an unreadable response from the AI service.", "CONFLICT");
    }

    const text = body.candidates?.[0]?.content?.parts
      ?.filter((p) => !p.thought && typeof p.text === "string")
      .map((p) => p.text ?? "")
      .join("")
      .trim();

    if (!text) {
      throw new AppError("AI Coach returned an empty response. Try rephrasing your prompt.", "CONFLICT");
    }

    return text;
  }

  if (sawRateLimit) {
    throw new AppError("AI rate limit reached right now. Please wait a minute and try again.", "CONFLICT");
  }
  if (sawTimeout) {
    throw new AppError("AI Coach timed out. Please try again.", "CONFLICT");
  }
  if (sawNotFound && lastStatus === 404) {
    throw new AppError("No supported AI model was found for this server configuration.", "CONFLICT");
  }
  throw new AppError(
    `AI Coach is temporarily busy${lastStatus ? ` (HTTP ${lastStatus})` : ""}. Please try again in a moment.`,
    "CONFLICT",
  );
}
