import express from "express";
import type { NextFunction, Request, Response } from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

if (!process.env.GEMINI_API_KEY) {
  for (const envFile of [".env.local", ".env"]) {
    const envPath = path.join(__dirname, envFile);
    if (fs.existsSync(envPath) && typeof process.loadEnvFile === "function") {
      try {
        process.loadEnvFile(envPath);
      } catch {
        // Ignore optional local env file errors
      }
    }
  }
}

const ALLOWED_ASPECT_RATIOS = new Set(["1:1", "3:4", "4:3", "9:16", "16:9"]);
const ALLOWED_IMAGE_MIMES = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_PROMPT_LENGTH = 2000;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
  if (!apiKey) {
    const err = new Error("GEMINI_API_KEY is not configured on the server.") as Error & {
      statusCode?: number;
    };
    err.statusCode = 500;
    throw err;
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function parseGeminiError(error: unknown): { status: number; message: string } {
  let status = 500;
  let rawMessage = "Unexpected Gemini API error.";

  if (error && typeof error === "object") {
    const errObj = error as { status?: number; statusCode?: number; code?: number; message?: string };
    const code = errObj.statusCode ?? errObj.status ?? errObj.code;
    if (typeof code === "number" && code >= 400 && code < 600) {
      status = code;
    }
    if (typeof errObj.message === "string" && errObj.message.trim().length > 0) {
      rawMessage = errObj.message;
      try {
        const parsed = JSON.parse(rawMessage);
        const nestedCode = parsed?.error?.code;
        if (typeof nestedCode === "number" && nestedCode >= 400 && nestedCode < 600) {
          status = nestedCode;
        }
        if (typeof parsed?.error?.message === "string") {
          rawMessage = parsed.error.message;
        }
      } catch {
        // Keep rawMessage when not JSON
      }
    }
  }

  if (status === 429) {
    return {
      status: 429,
      message:
        "Límite de cuota alcanzado para la generación de imágenes. Selecciona una clave de API con facturación en Settings > Secrets para habilitar este modelo.",
    };
  }
  if (status === 400 || status === 403) {
    return {
      status,
      message:
        "No se pudo autenticar con Gemini API. Verifica tu clave de API en Settings > Secrets.",
    };
  }

  return { status, message: rawMessage.split("\n")[0] };
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (error) {
      const { status } = parseGeminiError(error);
      const isTransient = status === 500 || status === 502 || status === 503 || status === 504;
      if (!isTransient || attempt >= maxRetries) {
        throw error;
      }
      attempt += 1;
      await new Promise((resolve) => setTimeout(resolve, 400 * Math.pow(2, attempt - 1)));
    }
  }
}

function extractGeneratedImage(response: {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        inlineData?: { data?: string; mimeType?: string };
      }>;
    };
  }>;
}): string | null {
  const parts = response.candidates?.[0]?.content?.parts ?? [];
  for (const part of parts) {
    if (part.inlineData?.data) {
      const mimeType = part.inlineData.mimeType || "image/png";
      return `data:${mimeType};base64,${part.inlineData.data}`;
    }
  }
  return null;
}

function parseBase64Image(input: string): { mimeType: string; data: string } | null {
  const dataUrlMatch = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/.exec(
    input.trim()
  );
  if (dataUrlMatch) {
    const mimeType = dataUrlMatch[1].toLowerCase();
    const data = dataUrlMatch[2].replace(/\s+/g, "");
    if (!ALLOWED_IMAGE_MIMES.has(mimeType) || !data) {
      return null;
    }
    return { mimeType, data };
  }

  const rawData = input.trim().replace(/\s+/g, "");
  if (!rawData || !/^[A-Za-z0-9+/=]+$/.test(rawData)) {
    return null;
  }
  return { mimeType: "image/png", data: rawData };
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: "10mb" }));

  app.post("/api/gemini/generate-machine-image", async (req: Request, res: Response) => {
    const rawPrompt = req.body?.prompt;
    const rawAspectRatio = req.body?.aspectRatio;

    if (typeof rawPrompt !== "string" || rawPrompt.trim().length === 0) {
      res.status(400).json({ error: "A non-empty prompt string is required." });
      return;
    }
    if (rawPrompt.length > MAX_PROMPT_LENGTH) {
      res.status(400).json({ error: "Prompt exceeds maximum allowed length." });
      return;
    }

    const aspectRatio =
      typeof rawAspectRatio === "string" && ALLOWED_ASPECT_RATIOS.has(rawAspectRatio)
        ? rawAspectRatio
        : "1:1";

    try {
      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: "gemini-3.1-flash-lite-image",
          contents: {
            parts: [
              {
                text: `A futuristic math learning machine icon, flat design, vector style, high resolution, related to: ${rawPrompt.trim()}`,
              },
            ],
          },
          config: {
            imageConfig: {
              aspectRatio,
            },
          },
        })
      );

      const image = extractGeneratedImage(response);
      if (!image) {
        res.status(502).json({ error: "The model did not return an image." });
        return;
      }

      res.json({ image });
    } catch (error) {
      const { status, message } = parseGeminiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/gemini/edit-machine-image", async (req: Request, res: Response) => {
    const rawBase64Image = req.body?.base64Image;
    const rawEditPrompt = req.body?.editPrompt;

    if (typeof rawEditPrompt !== "string" || rawEditPrompt.trim().length === 0) {
      res.status(400).json({ error: "A non-empty editPrompt string is required." });
      return;
    }
    if (rawEditPrompt.length > MAX_PROMPT_LENGTH) {
      res.status(400).json({ error: "editPrompt exceeds maximum allowed length." });
      return;
    }
    if (typeof rawBase64Image !== "string" || rawBase64Image.trim().length === 0) {
      res.status(400).json({ error: "A valid base64Image string is required." });
      return;
    }

    const parsedImage = parseBase64Image(rawBase64Image);
    if (!parsedImage) {
      res.status(400).json({ error: "Unsupported or invalid base64 image format." });
      return;
    }

    try {
      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: "gemini-3.1-flash-lite-image",
          contents: {
            parts: [
              {
                inlineData: {
                  data: parsedImage.data,
                  mimeType: parsedImage.mimeType,
                },
              },
              { text: rawEditPrompt.trim() },
            ],
          },
        })
      );

      const image = extractGeneratedImage(response);
      if (!image) {
        res.status(502).json({ error: "The model did not return an edited image." });
        return;
      }

      res.json({ image });
    } catch (error) {
      const { status, message } = parseGeminiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.use("/api", (_req: Request, res: Response) => {
    res.status(404).json({ error: "API route not found." });
  });

  if (process.env.NODE_ENV === "production") {
    const distDir = path.join(__dirname, "dist");
    app.use(express.static(distDir));
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method !== "GET") {
        next();
        return;
      }
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
