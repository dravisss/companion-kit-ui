import type { IncomingMessage, ServerResponse } from "node:http";
import type { Plugin } from "vite";

const MODEL = "gemma3:1b";
const OLLAMA = "http://127.0.0.1:11434";
const MAX_BODY = 64 * 1024;
const MAX_LINE = 256 * 1024;

type Message = { role: "user" | "assistant"; content: string };

function localRequest(req: IncomingMessage): boolean {
  const remote = req.socket.remoteAddress;
  if (
    !remote ||
    !(
      remote === "::1" ||
      remote === "127.0.0.1" ||
      remote === "::ffff:127.0.0.1"
    )
  )
    return false;
  try {
    const host = new URL(`http://${req.headers.host}`);
    if (
      !["localhost", "127.0.0.1", "[::1]"].includes(host.hostname) ||
      host.username ||
      host.password ||
      host.pathname !== "/"
    )
      return false;
    const origin = req.headers.origin;
    if (origin && origin !== host.origin) return false;
    // A browser POST must come from this server; command-line clients may omit Origin.
    if (
      !origin &&
      req.headers["sec-fetch-site"] &&
      req.headers["sec-fetch-site"] !== "same-origin"
    )
      return false;
    return true;
  } catch {
    return false;
  }
}

function error(res: ServerResponse, status: number, message: string) {
  if (res.headersSent) {
    res.destroy();
    return;
  }
  res.writeHead(status, {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(message);
}

async function readMessages(
  req: IncomingMessage,
  signal: AbortSignal,
): Promise<Message[]> {
  const data = await new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    const cleanup = () => {
      req.off("data", onData);
      req.off("end", onEnd);
      req.off("error", onError);
      signal.removeEventListener("abort", onAbort);
    };
    const onError = (cause: Error) => {
      cleanup();
      reject(cause);
    };
    const onAbort = () => {
      req.pause();
      onError(new Error("timeout"));
    };
    const onData = (part: Buffer) => {
      size += part.length;
      if (size > MAX_BODY) {
        req.pause();
        onError(new Error("too_large"));
        return;
      }
      chunks.push(part);
    };
    const onEnd = () => {
      cleanup();
      resolve(Buffer.concat(chunks));
    };
    req.on("data", onData);
    req.on("end", onEnd);
    req.on("error", onError);
    signal.addEventListener("abort", onAbort, { once: true });
    if (signal.aborted) onAbort();
  });
  let body: unknown;
  try {
    body = JSON.parse(data.toString("utf8"));
  } catch {
    throw new Error("invalid");
  }
  if (
    !body ||
    typeof body !== "object" ||
    !Array.isArray((body as { messages?: unknown }).messages)
  )
    throw new Error("invalid");
  const messages = (body as { messages: unknown[] }).messages;
  if (
    !messages.length ||
    messages.length > 32 ||
    !messages.every(
      (m) =>
        m &&
        typeof m === "object" &&
        ((m as Message).role === "user" ||
          (m as Message).role === "assistant") &&
        typeof (m as Message).content === "string" &&
        (m as Message).content.length <= 16000,
    )
  )
    throw new Error("invalid");
  return messages.map((m) => ({
    role: (m as Message).role,
    content: (m as Message).content,
  }));
}

async function handle(req: IncomingMessage, res: ServerResponse) {
  if (!localRequest(req)) return error(res, 403, "Acesso local necessário");
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return error(res, 405, "Método não permitido");
  }
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    req.method === "GET" ? 3000 : 60000,
  );
  const disconnected = () => {
    if (!res.writableEnded) controller.abort();
  };
  res.on("close", disconnected);
  try {
    if (req.method === "GET") {
      let ready = false;
      try {
        const upstream = await fetch(`${OLLAMA}/api/tags`, {
          signal: controller.signal,
        });
        if (upstream.ok) {
          const data = (await upstream.json()) as {
            models?: { name?: string; model?: string }[];
          };
          ready =
            Array.isArray(data.models) &&
            data.models.some((m) => m.name === MODEL || m.model === MODEL);
        }
      } catch {
        /* Offline is a normal readiness state. */
      }
      if (!res.destroyed) {
        res.writeHead(200, {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        });
        res.end(JSON.stringify({ ready, model: MODEL }));
      }
      return;
    }
    if (
      !req.headers["content-type"]?.toLowerCase().startsWith("application/json")
    )
      return error(res, 415, "Envie JSON");
    let messages: Message[];
    try {
      messages = await readMessages(req, controller.signal);
    } catch (cause) {
      return error(
        res,
        cause instanceof Error && cause.message === "too_large"
          ? 413
          : cause instanceof Error && cause.message === "timeout"
            ? 408
            : 400,
        "Mensagens inválidas ou muito grandes",
      );
    }
    const upstream = await fetch(`${OLLAMA}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        model: MODEL,
        messages,
        stream: true,
        options: {
          temperature: req.headers["x-companion-question"] === "focused" ? 0 : 0.25,
          num_ctx: 4096,
          num_predict: 320,
        },
      }),
    });
    if (!upstream.ok || !upstream.body)
      return error(res, 503, "Modelo local indisponível");
    const reader = upstream.body.getReader();
    const decoder = new TextDecoder();
    let pending = "";
    let complete = false;
    while (true) {
      const { value, done } = await reader.read();
      pending += decoder.decode(value, { stream: !done });
      if (pending.length > MAX_LINE && !pending.includes("\n"))
        throw new Error("Resposta local inválida");
      const lines = pending.split("\n");
      pending = done ? "" : lines.pop()!;
      for (const line of lines) {
        if (!line.trim()) continue;
        if (line.length > MAX_LINE) throw new Error("Resposta local inválida");
        const event = JSON.parse(line) as {
          message?: { content?: unknown };
          done?: boolean;
          error?: unknown;
        };
        if (event.error) throw new Error("Modelo local indisponível");
        if (
          typeof event.message?.content === "string" &&
          event.message.content
        ) {
          if (!res.headersSent)
            res.writeHead(200, {
              "Content-Type": "text/plain; charset=utf-8",
              "Cache-Control": "no-store",
              "X-Content-Type-Options": "nosniff",
            });
          res.write(event.message.content);
        }
        if (event.done) complete = true;
      }
      if (done) break;
    }
    if (!complete) throw new Error("Resposta local interrompida");
    if (!res.headersSent)
      res.writeHead(200, {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      });
    res.end();
  } catch {
    if (!res.destroyed)
      error(res, 503, "Modelo local indisponível ou resposta interrompida");
  } finally {
    clearTimeout(timeout);
    res.off("close", disconnected);
  }
}

export function localAiPlugin(): Plugin {
  const install = (server: {
    middlewares: {
      use: (
        handler: (
          req: IncomingMessage,
          res: ServerResponse,
          next: () => void,
        ) => void,
      ) => unknown;
    };
  }) => {
    server.middlewares.use((req, res, next) => {
      if (req.url?.split("?")[0] !== "/api/local-ai") return next();
      void handle(req, res);
    });
  };
  return {
    name: "companion-local-ai",
    configureServer: install,
    configurePreviewServer: install,
  };
}
