import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";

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
      hasCustomProxyKey: Boolean(process.env.CUSTOM_LLM_API_KEY?.trim()),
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

    res.status(400).json({
      ok: false,
      message: "Select an OpenAI-compatible custom endpoint to test server relay connectivity.",
    });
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
