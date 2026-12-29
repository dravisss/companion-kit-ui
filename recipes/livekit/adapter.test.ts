import { test } from "node:test";
import { strict as assert } from "node:assert";
import { EventEmitter } from "node:events";
import { RoomEvent, Track, type Room } from "livekit-client";
import { createLiveKitVoice, type LiveKitVoiceOptions } from "./adapter";
import type { VoiceState } from "../../packages/core/src/types";

const scope = {
  tenantId: "studio",
  workspaceId: "desk",
  sessionId: "research",
};
const grant = {
  serverUrl: "wss://example.invalid",
  token: "test-only",
  agentIdentity: "guide",
};
class SimulatedRoom extends EventEmitter {
  disposed = 0;
  connected = 0;
  closed = 0;
  published: boolean[] = [];
  delays?: Promise<void>;
  stopped = 0;
  deviceDenied = false;
  remoteParticipants = new Map();
  transcript?: Parameters<Room["registerTextStreamHandler"]>[1];
  localParticipant = {
    identity: "human",
    isMicrophoneEnabled: false,
    setMicrophoneEnabled: async (enabled: boolean) => {
      this.published.push(enabled);
      if (this.deviceDenied) throw new Error("private error");
      await this.delays;
      this.localParticipant.isMicrophoneEnabled = enabled;
      return {
        track: {
          stop: () => {
            this.stopped++;
            this.localParticipant.isMicrophoneEnabled = false;
          },
        },
      };
    },
  };
  registerTextStreamHandler(
    name: string,
    handler: NonNullable<SimulatedRoom["transcript"]>,
  ) {
    assert.equal(name, "lk.transcription");
    this.transcript = handler;
  }
  unregisterTextStreamHandler(name: string) {
    assert.equal(name, "lk.transcription");
    this.transcript = undefined;
  }
  async connect(
    url: string,
    token: string,
    options: { autoSubscribe: boolean },
  ) {
    this.connected++;
    assert.equal(url, "wss://example.invalid/");
    assert.equal(token, "test-only");
    assert.equal(options.autoSubscribe, false);
  }
  async disconnect(stop: boolean) {
    assert.equal(stop, true);
    this.closed++;
    this.localParticipant.isMicrophoneEnabled = false;
    this.emit(RoomEvent.Disconnected);
  }
  async dispose() {
    this.disposed++;
  }
}
function setup(overrides: Partial<LiveKitVoiceOptions> = {}) {
  const room = new SimulatedRoom(),
    states: VoiceState[] = [];
  let granted = 0;
  const voice = createLiveKitVoice({
    support: () => "supported",
    consent: async () => true,
    grant: async (s) => {
      assert.deepEqual(s, scope);
      granted++;
      return grant;
    },
    createRoom: () => room as unknown as Room,
    ...overrides,
  });
  const unsub = voice.subscribe((s) => states.push(s));
  return { room, voice, states, unsub, granted: () => granted };
}
test("policy lookup does not open the room or ask for the mic", async () => {
  for (const support of ["unsupported", "unknown"] as const) {
    const { voice, room, granted } = setup({ support: () => support });
    assert.equal((await voice.capabilities(scope)).voice?.support, support);
    await assert.rejects(voice.connect(scope), /permission unavailable/);
    assert.equal(granted(), 0);
    assert.deepEqual(room.published, []);
  }
});
test("denied consent prevents token acquisition; insecure URL never reaches SDK", async () => {
  const refused = setup({ consent: async () => false });
  await assert.rejects(refused.voice.connect(scope), /connection failed/);
  assert.equal(refused.granted(), 0);
  const invalid = setup({
    grant: async () => ({ ...grant, serverUrl: "ws://example.invalid" }),
  });
  await assert.rejects(invalid.voice.connect(scope));
  assert.equal(invalid.room.connected, 0);
});
test("connect, mute, reconnect and close keep voice independent and release owned resources", async () => {
  const { voice, room, states, unsub } = setup();
  await voice.connect(scope);
  assert.deepEqual(
    states.map((s) => s.status),
    ["off", "connecting", "listening"],
  );
  await assert.rejects(
    voice.connect({ ...scope, sessionId: "other" }),
    /Disconnect/,
  );
  await voice.setMuted(true);
  await voice.setMuted(true);
  assert.equal(states.at(-1)?.status, "muted");
  room.emit(RoomEvent.Reconnecting);
  assert.equal(states.at(-1)?.status, "connecting");
  room.emit(RoomEvent.Reconnected);
  assert.equal(states.at(-1)?.status, "muted");
  await voice.setMuted(false);
  assert.deepEqual(room.published, [true, false, true]);
  await assert.rejects(voice.interrupt(), /unsupported/);
  await voice.disconnect();
  await voice.disconnect();
  assert.equal(states.at(-1)?.status, "off");
  assert.equal(room.closed, 1);
  assert.equal(room.disposed, 1);
  assert.deepEqual(room.eventNames(), []);
  assert.equal(room.transcript, undefined);
  unsub();
});
test("playback is limited to agent audio, interruption is a host request, cleanup detaches the element", async () => {
  let interruptions = 0,
    attached = 0,
    detached = 0,
    subscribed = 0;
  const { voice, room, states } = setup({
    interrupt: async (value) => {
      assert.deepEqual(value, scope);
      interruptions++;
    },
  });
  const remote = { identity: grant.agentIdentity },
    foreign = { identity: "other" };
  const pub = {
    kind: Track.Kind.Audio,
    setSubscribed: (yes: boolean) => {
      if (yes) subscribed++;
    },
  };
  const track = {
    kind: Track.Kind.Audio,
    attach: () => {
      attached++;
      return { play: async () => {}, pause() {}, remove() {} };
    },
    detach: () => {
      detached++;
    },
  };
  await voice.connect(scope);
  for (const participant of [foreign, remote]) {
    room.emit(RoomEvent.TrackPublished, pub, participant);
    room.emit(RoomEvent.TrackSubscribed, track, pub, participant);
  }
  assert.equal(subscribed, 1);
  assert.equal(attached, 1);
  room.emit(RoomEvent.ActiveSpeakersChanged, [remote]);
  assert.equal(states.at(-1)?.status, "speaking");
  await voice.interrupt();
  assert.equal(interruptions, 1);
  assert.equal(states.at(-1)?.status, "speaking");
  room.emit(RoomEvent.ActiveSpeakersChanged, []);
  assert.equal(states.at(-1)?.status, "listening");
  await voice.disconnect();
  assert.equal(detached, 1);
});
test("transcription deltas replace the visible segment; unrelated senders and late transcripts are ignored", async () => {
  const { voice, room, states } = setup();
  await voice.connect(scope);
  const handler = room.transcript!;
  function segment(...chunks: string[]) {
    return {
      info: { attributes: { "lk.transcribed_track_id": "TR1" } },
      withAbortSignal: () => chunks,
    } as unknown as Parameters<typeof handler>[0];
  }
  await handler(segment("foreign"), { identity: "other" });
  assert.equal(states.at(-1)?.transcript, undefined);
  await handler(segment("Bom ", "dia."), { identity: "guide" });
  assert.equal(states.at(-1)?.transcript, "Bom dia.");
  await handler(segment("Olá."), { identity: "human" });
  assert.equal(states.at(-1)?.transcript, "Olá.");
  await voice.disconnect();
  await handler(segment("late"), { identity: "guide" });
  assert.deepEqual(states.at(-1), { status: "off" });
});
test("abort during microphone permission stops a late publication", async () => {
  const { voice, room, states } = setup();
  const abort = new AbortController();
  let finish!: () => void;
  room.delays = new Promise<void>((resolve) => {
    finish = resolve;
  });
  const pending = voice.connect(scope, abort.signal);
  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.deepEqual(room.published, [true]);
  abort.abort();
  await assert.rejects(
    voice.connect({ ...scope, sessionId: "different" }),
    /Disconnect/,
  );
  finish();
  await assert.rejects(pending, { name: "AbortError" });
  await voice.disconnect();
  assert.equal(room.stopped, 1);
  assert.equal(room.localParticipant.isMicrophoneEnabled, false);
  assert.deepEqual(states.at(-1), { status: "off" });
});
test("device denial, disconnect and policy revocation fail closed without leaking details", async () => {
  let allow = true;
  const denied = setup();
  denied.room.deviceDenied = true;
  await assert.rejects(denied.voice.connect(scope), {
    message: "LiveKit voice connection failed",
  });
  assert.equal(denied.states.at(-1)?.status, "error");
  assert.equal(denied.room.disposed, 1);
  const lost = setup();
  await lost.voice.connect(scope);
  lost.room.emit(RoomEvent.Disconnected);
  assert.equal(lost.states.at(-1)?.status, "error");
  await lost.voice.disconnect();
  assert.equal(lost.room.closed, 1);
  const revoked = setup({
    support: () => (allow ? "supported" : "unsupported"),
  });
  await revoked.voice.connect(scope);
  allow = false;
  await assert.rejects(revoked.voice.setMuted(false));
  await revoked.voice.disconnect();
  assert.equal(revoked.room.localParticipant.isMicrophoneEnabled, false);
});
