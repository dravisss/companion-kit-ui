import { createElement as h } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { empty, capabilities } from "@companion-kit/core";
import * as kit from "@companion-kit/react";
import "@companion-kit/react/styles.css";
import registry from "./registry.json";
const cases = {},
  minimal = {};
for (const file of Object.values(
  import.meta.glob("./g25-{shell,work,bots,dialog}.mjs", { eager: true }),
)) {
  for (const key in file.cases) {
    if (key in cases) throw Error("Duplicate fixture " + key);
    cases[key] = file.cases[key];
  }
  Object.assign(minimal, file.emptyCases);
}
const scope = { workspaceId: "boreal", sessionId: "cais" };
const directory = {
  async list() {
    return {
      items: [
        { scope, title: "Mapa Boreal", updatedAt: "2026-01-02T11:00:00Z" },
      ],
      nextCursor: null,
    };
  },
};
const adapter = {
  id: "boreal",
  async getSnapshot(scope) {
    return {
      ...empty(scope),
      capabilities: capabilities("boreal", [
        "chat",
        "tasks",
        "conversationHistory",
      ]),
      messages: [
        {
          id: "f01",
          role: "assistant",
          text: "O barco já chegou.",
          complete: true,
        },
      ],
      runs: [{ id: "run", status: "running", label: "Rota Boreal" }],
      tasks: [
        { id: "t", runId: "run", title: "Consultar marés", status: "running" },
      ],
    };
  },
  subscribe() {
    return () => {};
  },
  async dispatch() {
    throw Error("Unexpected dispatch");
  },
};
const blocks = new Set([
  "FloatingCompanion",
  "AgentWorkspace",
  "ConversationNavigator",
  "MissionControl",
  "LiveCompanion",
]);
const main = document.querySelector("main");
const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
window.inventory = registry.items.map((item) => ({
  slug: item.name,
  name: item.meta.export,
}));
window.probe = async ({ name }, mode) => {
  const host = mode === "host" || mode === "afterDemo";
  const errors = [];
  if (!kit[name] || !(name in cases)) return { errors: ["missing " + name] };
  const fault = (e) => errors.push(String(e.message || e.reason || e));
  window.addEventListener("error", fault);
  window.addEventListener("unhandledrejection", fault);
  const root = createRoot(main, {
    onUncaughtError: fault,
    onRecoverableError: fault,
  });
  let result;
  try {
    const none = minimal[name] ?? {};
    if (mode === "afterDemo" || mode === "cleared") {
      const before = mode === "cleared" ? cases[name] : { ...none, demo: true };
      flushSync(() => root.render(h(kit[name], before)));
      await frame();
    }
    const props = host ? cases[name] : none;
    let component = h(kit[name], props);
    if (host && name === "MascotPlayground")
      component = h(
        kit.MascotArtProvider,
        {
          mascot: {
            name: "Boreal",
            renderArt: () => h("circle", { cx: 100, cy: 100, r: 70 }),
          },
        },
        component,
      );
    if (host && blocks.has(name))
      component = h(
        kit.CompanionProvider,
        { adapter, scope, directory },
        component,
      );
    flushSync(() => root.render(component));
    await frame();
    await frame();
    const text = document.body.innerText.replace(/\s+/g, " ").trim();
    const labels = [
      ...document.querySelectorAll("[aria-label],input,textarea,[title]"),
    ]
      .map((e) =>
        [e.getAttribute("aria-label"), e.title, e.placeholder, e.value]
          .filter(Boolean)
          .join(" "),
      )
      .join(" ");
    const dom = document.body.querySelectorAll(
      "main *,body > :not(main,script,style)",
    ).length;
    const controls = [
      ...document.querySelectorAll(
        "button:not(:disabled),input:not(:disabled),textarea:not(:disabled)",
      ),
    ].length;
    const documentContent =
      document.querySelector("iframe")?.srcdoc?.includes("Cais Boreal") ??
      false;
    result = { text, labels, dom, controls, documentContent };
  } catch (e) {
    fault(e);
  } finally {
    root.unmount();
    await Promise.resolve();
    if (
      main.children.length ||
      document.querySelector("body > :not(main,script,style)")
    )
      errors.push("leaked DOM");
    window.removeEventListener("error", fault);
    window.removeEventListener("unhandledrejection", fault);
  }
  return { ...result, errors };
};

// Deliberately reuse an example ID to catch stale local edits across modes.
window.exercise = async () => {
  const root = createRoot(main);
  const calls = [];
  const mount = async (name, props) => {
    flushSync(() => root.render(h(kit[name], props)));
    await frame();
  };
  const hit = async (selector) => {
    const node = document.querySelector(selector);
    if (!node || node.disabled) throw Error("Missing action " + selector);
    node.click();
    await frame();
  };
  try {
    await mount("BotMemory", { demo: true });
    await hit(".ck-rel-remove");
    const sameId = { ...cases.BotMemory.bots[0], id: "rele" };
    await mount("BotMemory", { bots: [sameId] });
    if (
      !document.body.innerText.includes(sameId.memory[0]) ||
      main.querySelector(".ck-rel-remove")
    )
      throw Error("stale memory");
    calls.push("memory reset");
    await mount("AgentComposer", { demo: true });
    const input = main.querySelector("textarea");
    Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      "value",
    ).set.call(input, "Private sample draft");
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await frame();
    if (input.value !== "Private sample draft") throw Error("draft not set");
    await mount("AgentComposer", { onSend: () => false });
    if (main.querySelector("textarea").value) throw Error("stale draft");
    calls.push("draft reset");
    await mount("NewChatAction", { onCreate: () => calls.push("create") });
    await hit("main button");
    await mount("ApprovalCard", {
      ...cases.ApprovalCard,
      onDecision: (decision) => calls.push(decision),
    });
    await hit(".ck-r-decide .ck-r-primary");
    await mount("AgentComposer", {
      ...cases.AgentComposer,
      onSend: (payload) => {
        calls.push(payload.text);
        return true;
      },
    });
    await hit(".ck-send");
    await mount("PresenceDock", { onOpen: () => calls.push("open") });
    await hit(".ck-dock-pet");
    if (main.querySelector(".ck-dock-actions")) throw Error("empty toolbar");
    return calls;
  } finally {
    root.unmount();
  }
};
