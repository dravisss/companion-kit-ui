export type ID = string;
export type Json =
  | null
  | boolean
  | number
  | string
  | Json[]
  | {
      [key: string]: Json;
    };
export type Capability =
  | "chat"
  | "streaming"
  | "multiAgent"
  | "tasks"
  | "approvals"
  | "artifacts"
  | "memory"
  | "frontendTools"
  | "sharedState"
  | "cancel"
  | "resume"
  | "background"
  | "attachments"
  | "voice"
  | "screenShare"
  | "conversationHistory"
  | "createConversation"
  | "artifactIndex";
export type Support = "supported" | "unsupported" | "unknown";
export type CapabilityInfo = {
  support: Support;
  source: string;
  reason?: string;
};
export type Capabilities = Record<Capability, CapabilityInfo>;
export type Scope = {
  tenantId?: ID;
  workspaceId?: ID;
  sessionId: ID;
};
export type Status =
  | "queued"
  | "running"
  | "waiting"
  | "completed"
  | "failed"
  | "cancelled"
  | "unknown";
export type PromptOptions = {
  modelId?: ID;
  skillId?: ID;
  toolIds?: ID[];
  contextRefs?: ID[];
};
export type Message = PromptOptions & {
  id: ID;
  runId?: ID;
  agentId?: ID;
  role: "user" | "assistant" | "system" | "tool";
  text: string;
  complete: boolean;
};
export type Run = {
  id: ID;
  parentRunId?: ID;
  agentId?: ID;
  status: Status;
  label?: string;
  error?: string;
};
export type Agent = {
  id: ID;
  runId: ID;
  parentAgentId?: ID;
  name: string;
  status: Status;
  model?: string;
};
export type Task = {
  id: ID;
  runId: ID;
  parentTaskId?: ID;
  agentId?: ID;
  title: string;
  status: Status;
  progress?: number;
};
export type ToolCall = {
  id: ID;
  runId: ID;
  agentId?: ID;
  name: string;
  status: Status;
  input?: Json;
  output?: Json;
};
export type Approval = {
  id: ID;
  runId: ID;
  toolCallId?: ID;
  title: string;
  description?: string;
  status: "pending" | "approved" | "rejected" | "expired";
};
export type Artifact = {
  id: ID;
  runId: ID;
  title: string;
  mediaType: string;
  locator: string;
  version?: string;
};
export type VoiceState = {
  status: "off" | "connecting" | "listening" | "speaking" | "muted" | "error";
  transcript?: string;
};
export type Snapshot = {
  schemaVersion: 1;
  scope: Scope;
  cursor: string | null;
  capabilities: Capabilities;
  messages: Message[];
  runs: Run[];
  agents: Agent[];
  tasks: Task[];
  tools: ToolCall[];
  approvals: Approval[];
  artifacts: Artifact[];
  voice: VoiceState;
};
export type EventPayload =
  | { type: "snapshot"; data: Snapshot }
  | { type: "capabilities.changed"; data: Capabilities }
  | { type: "message.upsert"; data: Message }
  | { type: "message.delta"; messageId: ID; delta: string }
  | { type: "run.upsert"; data: Run }
  | { type: "agent.upsert"; data: Agent }
  | { type: "task.upsert"; data: Task }
  | { type: "tool.upsert"; data: ToolCall }
  | { type: "approval.upsert"; data: Approval }
  | { type: "artifact.upsert"; data: Artifact }
  | { type: "voice.changed"; data: VoiceState }
  | { type: "custom"; name: string; data: Json };
export type CompanionEvent = EventPayload & {
  schemaVersion: 1;
  eventId: ID;
  scope: Scope;
  streamId: ID;
  sequence: number;
  cursor: string;
  timestamp: string;
  runId?: ID;
};
export type CommandPayload =
  | ({ type: "sendMessage"; text: string; agentId?: ID } & PromptOptions)
  | { type: "startRun"; agentId?: ID; input: Json }
  | { type: "cancelRun"; runId: ID }
  | { type: "resumeRun"; runId: ID; data?: Json }
  | {
      type: "respondApproval";
      approvalId: ID;
      decision: "approve" | "reject";
      data?: Json;
    };
export type CompanionCommand = CommandPayload & {
  commandId: ID;
  scope: Scope;
};
export type CommandReceipt =
  | { commandId: ID; accepted: true; runId?: ID }
  | {
      commandId: ID;
      accepted: false;
      code:
        | "unsupported"
        | "forbidden"
        | "conflict"
        | "offline"
        | "invalid"
        | "failed";
      message: string;
    };
export interface RuntimeAdapter {
  readonly id: string;
  getSnapshot(scope: Scope, signal?: AbortSignal): Promise<Snapshot>;
  subscribe(
    scope: Scope,
    options: {
      afterCursor: string | null;
      signal: AbortSignal;
    },
    onEvent: (event: CompanionEvent) => void,
    onError: (error: Error) => void,
  ): () => void;
  dispatch(
    command: CompanionCommand,
    signal?: AbortSignal,
  ): Promise<CommandReceipt>;
  dispose?(): void;
}
export interface VoiceAdapter {
  readonly id: string;
  capabilities(scope: Scope): Promise<Partial<Capabilities>>;
  connect(scope: Scope, signal?: AbortSignal): Promise<void>;
  subscribe(onState: (state: VoiceState) => void): () => void;
  setMuted(muted: boolean): Promise<void>;
  interrupt(): Promise<void>;
  disconnect(): Promise<void>;
}

export type Surface =
  | "mascot"
  | "popover"
  | "floating"
  | "sidebar"
  | "workspace"
  | "fullscreen"
  | "hud";
export type SurfaceState = {
  surface: Surface;
  previousNonFullscreen: Exclude<Surface, "fullscreen">;
  historyOpen: boolean;
  artifactsOpen: boolean;
  floatingRect?: { x: number; y: number; width: number; height: number };
};
export type WorkspaceScope = Omit<Scope, "sessionId">;
export type ConversationSummary = {
  scope: Scope;
  title: string;
  updatedAt: string;
  runStatus?: Status;
  artifactCount?: number;
};
export type Page<T> = { items: T[]; nextCursor: string | null };
export interface ConversationDirectoryAdapter {
  list(
    scope: WorkspaceScope,
    options: {
      query?: string;
      cursor?: string;
      limit: number;
      signal?: AbortSignal;
    },
  ): Promise<Page<ConversationSummary>>;
  create(
    scope: WorkspaceScope,
    options: {
      title?: string;
      commandId: ID;
      signal?: AbortSignal;
    },
  ): Promise<ConversationSummary>;
}
export type ArtifactSummary = Artifact & {
  scope: Scope;
  createdAt: string;
  updatedAt?: string;
};
export interface ArtifactLibraryAdapter {
  list(
    scope: WorkspaceScope,
    options: {
      sessionId?: ID;
      query?: string;
      cursor?: string;
      limit: number;
      signal?: AbortSignal;
    },
  ): Promise<Page<ArtifactSummary>>;
  get(
    scope: Scope,
    artifactId: ID,
    signal?: AbortSignal,
  ): Promise<{
    artifact: ArtifactSummary;
    content?: string;
    authorizedUrl?: string;
    canCopy?: boolean;
    canDownload?: boolean;
    expiresAt?: number;
  }>;
}
