import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in the server environment.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "hololab",
      },
    },
  });
}

function validateHttpUrl(raw: string): string {
  const parsed = new URL(raw.trim());
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Base URL must start with http:// or https://");
  }
  return parsed.toString().replace(/\/+$/, "");
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      hasServerGeminiKey: Boolean(process.env.GEMINI_API_KEY),
      model: "gemini-4-hydrogen",
    });
  });

  app.post("/api/test-connection", async (req, res) => {
    const { mode, baseUrl, model, apiKey } = req.body as {
      mode?: string;
      baseUrl?: string;
      model?: string;
      apiKey?: string;
    };
    const started = Date.now();

    if (mode === "custom-endpoint") {
      if (!baseUrl || typeof baseUrl !== "string") {
        res.status(400).json({ ok: false, message: "Please provide a valid Base URL." });
        return;
      }
      try {
        const cleanBase = validateHttpUrl(baseUrl);
        const key =
          (typeof apiKey === "string" && apiKey.trim()) ||
          process.env.CUSTOM_LLM_API_KEY?.trim() ||
          "";
        const headers: Record<string, string> = {};
        if (key) headers.Authorization = `Bearer ${key}`;

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 7000);
        const probe = await fetch(`${cleanBase}/models`, {
          method: "GET",
          headers,
          signal: controller.signal,
        });
        clearTimeout(timeout);
        const latencyMs = Date.now() - started;
        if (probe.ok) {
          res.json({
            ok: true,
            message: `Connected · ${model || "default model"} · ${cleanBase}`,
            latencyMs,
          });
          return;
        }
        if (probe.status === 401 || probe.status === 403) {
          res.status(probe.status).json({
            ok: false,
            message: `Authentication failed (${probe.status}). Check the API key for this endpoint.`,
            latencyMs,
          });
          return;
        }
        if (probe.status === 404) {
          res.json({
            ok: true,
            message: `Reachable (404 on /models) · ${model || "default model"} may still work`,
            latencyMs,
          });
          return;
        }
        res.status(502).json({
          ok: false,
          message: `Gateway responded with HTTP ${probe.status}`,
          latencyMs,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Could not reach custom gateway.";
        res.status(502).json({ ok: false, message: msg });
      }
      return;
    }

    // Built-in Gemini server check
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        ok: false,
        message: "Built-in Gemini needs GEMINI_API_KEY in the server environment. Use a custom endpoint instead if you only have an OpenUI Gateway key.",
      });
      return;
    }
    res.json({
      ok: true,
      message: "Connected · Built-in Gemini 4 Flash streaming ready",
      latencyMs: Date.now() - started,
    });
  });

  app.post("/api/generate", async (req, res) => {
    const { prompt, systemPrompt } = req.body as {
      prompt?: string;
      systemPrompt?: string;
    };

    if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
      res.status(400).json({ error: "A non-empty 3D prompt is required." });
      return;
    }

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const sendEvent = (payload: Record<string, unknown>) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      const ai = createGeminiClient();
      const userPrompt = `Generate a complete, detailed 3D holographic OpenUI Lang scene for: "${prompt.trim()}".
Remember:
- Output ONLY raw OpenUI Lang statements, one per line. No markdown fences or prose.
- Line 1 MUST be: root = HoloScene(title, subtitle, themeColor, cameraDist, [parts...], [rings...], [particles...], [controls...], [callouts...])
- Include 16 to 22 interlocking HoloPart statements, 2 to 4 HoloRing statements, 1 to 2 HoloParticles statements, 5 HoloControl statements (explode, speed, bloom, wireframe, autoRotate), and 5 to 7 HoloCallout statements.`;

      const attempts: Array<{ model: string; thinkingLevel: ThinkingLevel }> = [
        { model: "gemini-4-hydrogen", thinkingLevel: ThinkingLevel.LOW },
        { model: "gemini-3.5-flash-lite", thinkingLevel: ThinkingLevel.MINIMAL },
      ];

      let streamedAny = false;
      let lastError: unknown = null;

      for (let i = 0; i < attempts.length; i++) {
        const attempt = attempts[i];
        try {
          const stream = await ai.models.generateContentStream({
            model: attempt.model,
            contents: userPrompt,
            config: {
              systemInstruction: systemPrompt || "",
              thinkingConfig: {
                thinkingLevel: attempt.thinkingLevel,
              },
            },
          });

          for await (const chunk of stream) {
            const text = chunk.text;
            if (text) {
              streamedAny = true;
              sendEvent({ delta: text });
            }
          }
          lastError = null;
          break;
        } catch (attemptErr) {
          lastError = attemptErr;
          const errStr = attemptErr instanceof Error ? attemptErr.message : String(attemptErr);
          const isTransient = /503|UNAVAILABLE|429|overloaded|high demand/i.test(errStr);
          if (streamedAny || !isTransient || i === attempts.length - 1) {
            throw attemptErr;
          }
          await new Promise((r) => setTimeout(r, 600));
        }
      }

      if (lastError) throw lastError;

      sendEvent({ done: true });
      res.end();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to stream OpenUI Lang from Gemini.";
      sendEvent({ error: message });
      res.end();
    }
  });

  app.post("/api/custom-generate", async (req, res) => {
    const { prompt, systemPrompt, baseUrl, model, apiKey } = req.body as {
      prompt?: string;
      systemPrompt?: string;
      baseUrl?: string;
      model?: string;
      apiKey?: string;
    };

    if (!prompt || !prompt.trim() || !baseUrl || !baseUrl.trim()) {
      res.status(400).json({ error: "Prompt and Base URL are required." });
      return;
    }

    let cleanBase: string;
    try {
      cleanBase = validateHttpUrl(baseUrl);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "Invalid Base URL.",
      });
      return;
    }

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const sendEvent = (payload: Record<string, unknown>) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      const effectiveKey =
        (typeof apiKey === "string" && apiKey.trim()) ||
        process.env.CUSTOM_LLM_API_KEY?.trim() ||
        "";
      if (effectiveKey) {
        headers.Authorization = `Bearer ${effectiveKey}`;
      } else if (cleanBase.includes("api.thesys.dev")) {
        sendEvent({
          error:
            "OpenUI Gateway needs an API key. Add it in Settings → API Key, or set CUSTOM_LLM_API_KEY on the server.",
        });
        res.end();
        return;
      }

      const upstream = await fetch(`${cleanBase}/chat/completions`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model: (model && model.trim()) || "gpt-4o-mini",
          stream: true,
          messages: [
            { role: "system", content: systemPrompt || "" },
            {
              role: "user",
              content: `Design and stream a complete 3D holographic OpenUI Lang scene for: ${prompt.trim()}`,
            },
          ],
        }),
      });

      if (!upstream.ok) {
        const errBody = await upstream.text().catch(() => upstream.statusText);
        sendEvent({ error: `Custom gateway error (${upstream.status}): ${errBody.slice(0, 260)}` });
        res.end();
        return;
      }

      if (!upstream.body) {
        sendEvent({ error: "Custom gateway returned no streaming body." });
        res.end();
        return;
      }

      const reader = upstream.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith("data:")) continue;
          const payloadStr = line.slice(5).trim();
          if (!payloadStr || payloadStr === "[DONE]") continue;
          try {
            const parsed = JSON.parse(payloadStr) as {
              choices?: Array<{ delta?: { content?: string } }>;
            };
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              sendEvent({ delta });
            }
          } catch {
            // ignore partial SSE chunks
          }
        }
      }

      sendEvent({ done: true });
      res.end();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to connect to custom OpenAI-compatible gateway.";
      sendEvent({ error: message });
      res.end();
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("/{*splat}", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`HOLOLAB server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
