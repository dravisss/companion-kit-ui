import { z } from "zod";
import type {
  Capabilities,
  Capability,
  Snapshot,
  CompanionEvent,
  CompanionCommand,
  Scope,
} from "./types";
const id = z.string().trim().min(1).max(256),
  text = z.string().max(100_000),
  label = z.string().max(1024),
  data = z.json();
export const scopeSchema = z.object({
  sessionId: id,
  workspaceId: id.optional(),
  tenantId: id.optional(),
});
export const scopeKey = (s: Scope) =>
  JSON.stringify([s.tenantId, s.workspaceId, s.sessionId]);
export const keys = [
  "chat",
  "streaming",
  "multiAgent",
  "tasks",
  "approvals",
  "artifacts",
  "memory",
  "frontendTools",
  "sharedState",
  "cancel",
  "resume",
  "background",
  "attachments",
  "voice",
  "screenShare",
  "conversationHistory",
  "createConversation",
  "artifactIndex",
] as const;
export const capabilities = (
  source: string,
  enabled: Capability[] = [],
): Capabilities =>
  Object.fromEntries(
    keys.map((k) => [
      k,
      { source, support: enabled.includes(k) ? "supported" : "unknown" },
    ]),
  ) as Capabilities;
const caps = z.record(
  z.enum(keys),
  z.object({
    support: z.enum(["supported", "unknown", "unsupported"]),
    source: id,
    reason: label.optional(),
  }),
);
const status = z.enum([
  "queued",
  "running",
  "waiting",
  "completed",
  "failed",
  "cancelled",
  "unknown",
]);
const base = { id, runId: id, agentId: id.optional() };
const promptOptions = {
  modelId: id.optional(),
  skillId: id.optional(),
  toolIds: z.array(id).max(64).optional(),
  contextRefs: z.array(id).max(64).optional(),
};
const message = z.object({
  ...promptOptions,
  ...base,
  runId: id.optional(),
  role: z.enum(["user", "assistant", "system", "tool"]),
  text,
  complete: z.boolean(),
});
const run = z.object({
  id,
  agentId: id.optional(),
  parentRunId: id.optional(),
  status,
  label: label.optional(),
  error: label.optional(),
});
const task = z.object({
  ...base,
  parentTaskId: id.optional(),
  title: label,
  status,
  progress: z.number().min(0).max(1).optional(),
});
const agent = z.object({
  id,
  runId: id,
  parentAgentId: id.optional(),
  name: label,
  status,
  model: label.optional(),
});
const tool = z.object({
  ...base,
  name: label,
  status,
  input: data.optional(),
  output: data.optional(),
});
const approval = z.object({
  id,
  runId: id,
  toolCallId: id.optional(),
  title: label,
  description: text.optional(),
  status: z.enum(["pending", "approved", "rejected", "expired"]),
});
const artifact = z.object({
  id,
  runId: id,
  title: label,
  mediaType: id,
  locator: z
    .string()
    .max(2048)
    .regex(/^(?:https:\/\/[^\s/]+\/[^\s]*|[a-zA-Z0-9_-]+)$/),
  version: id.optional(),
});
const voice = z.object({
  status: z.enum([
    "off",
    "connecting",
    "listening",
    "speaking",
    "muted",
    "error",
  ]),
  transcript: text.optional(),
});
const version = { schemaVersion: z.literal(1), scope: scopeSchema };
export const snapshotSchema = z.object({
  ...version,
  cursor: label.nullable(),
  capabilities: caps,
  messages: z.array(message),
  agents: z.array(agent),
  runs: z.array(run),
  tasks: z.array(task),
  tools: z.array(tool),
  approvals: z.array(approval),
  artifacts: z.array(artifact),
  voice,
});
export function empty(scope: Scope): Snapshot {
  return {
    schemaVersion: 1,
    scope,
    cursor: null,
    capabilities: capabilities("initial"),
    messages: [],
    agents: [],
    runs: [],
    tasks: [],
    tools: [],
    approvals: [],
    artifacts: [],
    voice: { status: "off" },
  };
}
const event = <T extends string, D extends z.ZodType>(type: T, data: D) =>
  z.object({ type: z.literal(type), data });
export const eventSchema = z.intersection(
  z.object({
    ...version,
    eventId: id,
    sequence: z.number().int().nonnegative(),
    streamId: id,
    cursor: label,
    timestamp: z.iso.datetime({ offset: true }),
    runId: id.optional(),
  }),
  z.discriminatedUnion("type", [
    event("snapshot", snapshotSchema),
    event("capabilities.changed", caps),
    event("message.upsert", message),
    event("run.upsert", run),
    event("agent.upsert", agent),
    event("task.upsert", task),
    event("tool.upsert", tool),
    event("approval.upsert", approval),
    event("artifact.upsert", artifact),
    event("voice.changed", voice),
    z.object({ type: z.literal("message.delta"), messageId: id, delta: text }),
    z.object({ type: z.literal("custom"), name: id, data }),
  ]),
);
export const commandSchema = z.intersection(
  z.object({ commandId: id, scope: scopeSchema }),
  z.discriminatedUnion("type", [
    z.object({
      type: z.literal("sendMessage"),
      text: text.trim().min(1),
      ...promptOptions,
      agentId: id.optional(),
    }),
    z.object({
      type: z.literal("startRun"),
      input: data,
      agentId: id.optional(),
    }),
    z.object({
      type: z.literal("respondApproval"),
      approvalId: id,
      decision: z.enum(["approve", "reject"]),
      data: data.optional(),
    }),
    z.object({
      type: z.literal("resumeRun"),
      runId: id,
      data: data.optional(),
    }),
    z.object({ type: z.literal("cancelRun"), runId: id }),
  ]),
);
export const receiptSchema = z.discriminatedUnion("accepted", [
  z.object({ accepted: z.literal(true), commandId: id, runId: id.optional() }),
  z.object({
    accepted: z.literal(false),
    commandId: id,
    code: z.enum([
      "unsupported",
      "forbidden",
      "conflict",
      "offline",
      "invalid",
      "failed",
    ]),
    message: label,
  }),
]);
export function allowed(s: Snapshot, c: CompanionCommand) {
  const k: Record<CompanionCommand["type"], Capability> = {
    sendMessage: "chat",
    startRun: "tasks",
    respondApproval: "approvals",
    cancelRun: "cancel",
    resumeRun: "resume",
  };
  return (
    scopeKey(s.scope) === scopeKey(c.scope) &&
    s.capabilities[k[c.type]].support === "supported" &&
    !(
      c.type === "sendMessage" &&
      c.contextRefs?.length &&
      s.capabilities.attachments.support !== "supported"
    )
  );
}
export function parseEvent(raw: unknown): CompanionEvent {
  const size = JSON.stringify(raw)?.length;
  if (!size || size > 2_000_000) throw Error("Evento fora do limite");
  return eventSchema.parse(raw);
}
