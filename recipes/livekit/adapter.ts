import {
  Room,
  RoomEvent,
  Track,
  type RemoteTrack,
  type RoomEventCallbacks,
} from "livekit-client";
import type {
  Scope,
  Support,
  VoiceAdapter,
  VoiceState,
} from "../../packages/core/src/types";

export interface LiveKitGrant {
  serverUrl: string;
  token: string;
  agentIdentity: string;
}
export interface LiveKitVoiceOptions {
  /** This check must not request a token or open a device. */
  support(scope: Readonly<Scope>): Support;
  /** Confirm microphone use for this specific session before obtaining a grant. */
  consent(scope: Readonly<Scope>, signal: AbortSignal): Promise<boolean>;
  /** The authenticated host mints the participant JWT on its server. */
  grant(scope: Readonly<Scope>, signal: AbortSignal): Promise<LiveKitGrant>;
  /** Only supply this if the host provides an authenticated speech interruption route. */
  interrupt?(scope: Readonly<Scope>, signal: AbortSignal): Promise<void>;
  /** The adapter owns the room. Return a fresh instance per connection. */
  createRoom?(): Room;
}

const topic = "lk.transcription";
const cancelled = () => new DOMException("Voice session closed", "AbortError");
type Session = {
  scope: Readonly<Scope>;
  controller: AbortController;
  cleanup: Array<() => void>;
  room?: Room;
  ready: boolean;
  reconnecting: boolean;
  talking: boolean;

  revision: number;
};

/** One active media session. This adapter does not own chat messages or agent runs. */
export function createLiveKitVoice(options: LiveKitVoiceOptions): VoiceAdapter {
  let active: Session | undefined;
  let state: VoiceState = { status: "off" };
  const listeners = new Set<(state: VoiceState) => void>();
  let closing: Promise<void> = Promise.resolve();
  // getUserMedia cannot be aborted by the SDK while the browser prompt is open.
  // Do not let a second session start capturing before this prompt resolves.
  let mediaPending = false;
  async function microphone(s: Session, room: Room, enabled: boolean) {
    if (mediaPending) throw new Error("A microphone change is pending");
    mediaPending = true;
    try {
      const publication =
        await room.localParticipant.setMicrophoneEnabled(enabled);
      if (active !== s) {
        publication?.track?.stop();
        throw cancelled();
      }
      if (
        room.localParticipant.isMicrophoneEnabled !== enabled ||
        options.support(s.scope) !== "supported"
      )
        throw new Error();
    } finally {
      mediaPending = false;
    }
  }
  function emit(next: VoiceState) {
    state = next;
    for (const listener of listeners) listener({ ...state });
  }
  function valid(s: Session) {
    if (active !== s || s.controller.signal.aborted) throw cancelled();
  }
  function update(s: Session, transcript = state.transcript) {
    if (active !== s || !s.ready || !s.room) return;
    const status = s.reconnecting
      ? "connecting"
      : !s.room.localParticipant.isMicrophoneEnabled
        ? "muted"
        : s.talking
          ? "speaking"
          : "listening";
    emit(transcript === undefined ? { status } : { status, transcript });
  }
  function close(s: Session, status: "error" | "off") {
    if (active !== s) return closing;
    active = undefined;
    s.controller.abort();
    for (const release of s.cleanup.splice(0).reverse()) {
      try {
        release();
      } catch {
        /* Still release the remaining owned resources. */
      }
    }
    const room = s.room;
    s.room = undefined;
    if (room)
      closing = (async () => {
        try {
          await room.disconnect(true);
        } finally {
          await room.dispose();
        }
      })();
    emit({ status });
    return closing;
  }
  function fail(s: Session) {
    void close(s, "error").catch(() => {});
  }
  function listen(s: Session, room: Room, agent: string) {
    function on<K extends keyof RoomEventCallbacks>(
      event: K,
      callback: RoomEventCallbacks[K],
    ) {
      room.on(event, callback);
      s.cleanup.push(() => room.off(event, callback));
    }
    const audio = new Map<RemoteTrack, HTMLMediaElement>();
    function release(track: RemoteTrack) {
      const node = audio.get(track);
      if (!node) return;
      audio.delete(track);
      node.pause();
      track.detach(node);
      node.remove();
    }
    s.cleanup.push(() => {
      for (const track of audio.keys()) release(track);
    });
    on(RoomEvent.TrackPublished, (publication, participant) => {
      if (
        participant.identity === agent &&
        publication.kind === Track.Kind.Audio
      )
        publication.setSubscribed(true);
    });
    on(RoomEvent.TrackSubscribed, (track, _, participant) => {
      if (
        active !== s ||
        track.kind !== Track.Kind.Audio ||
        participant.identity !== agent ||
        audio.has(track)
      )
        return;
      try {
        const element = track.attach();
        audio.set(track, element);
        void element.play().catch(() => {
          if (audio.get(track) === element) fail(s);
        });
      } catch {
        fail(s);
      }
    });
    on(RoomEvent.TrackUnsubscribed, (track) => {
      release(track);
      if (!audio.size) {
        s.talking = false;
        update(s);
      }
    });
    on(RoomEvent.ActiveSpeakersChanged, (speakers) => {
      s.talking = audio.size > 0 && speakers.some((p) => p.identity === agent);
      update(s);
    });
    on(RoomEvent.Reconnecting, () => {
      s.reconnecting = true;
      s.talking = false;
      update(s);
    });
    on(RoomEvent.SignalReconnecting, () => {
      s.reconnecting = true;
      s.talking = false;
      update(s);
    });
    on(RoomEvent.Reconnected, () => {
      s.reconnecting = false;
      update(s);
    });
    on(RoomEvent.TrackMuted, () => update(s));
    on(RoomEvent.TrackUnmuted, () => update(s));
    on(RoomEvent.LocalTrackUnpublished, () => update(s));
    on(RoomEvent.MediaDevicesError, () => fail(s));
    on(RoomEvent.Disconnected, () => fail(s));
    room.registerTextStreamHandler(topic, async (reader, sender) => {
      if (active !== s || !reader.info.attributes?.["lk.transcribed_track_id"])
        return;
      if (
        sender.identity !== agent &&
        sender.identity !== room.localParticipant.identity
      )
        return;
      const revision = ++s.revision;
      try {
        let text = "";
        for await (const chunk of reader.withAbortSignal(s.controller.signal)) {
          if (active !== s || revision !== s.revision) return;
          text = (text + chunk).slice(-8192);
          update(s, text);
        }
      } catch {
        /* A cancelled segment does not end the microphone session. */
      }
    });
    s.cleanup.push(() => room.unregisterTextStreamHandler(topic));
  }
  function current() {
    const s = active;
    if (!s?.ready || !s.room || s.reconnecting)
      throw new Error("Voice is not connected");
    if (options.support(s.scope) !== "supported") {
      fail(s);
      throw new Error("Voice permission unavailable");
    }
    return { s, room: s.room };
  }
  return {
    id: "livekit",
    async capabilities(scope) {
      return {
        voice: {
          support: options.support(scope),
          source: "livekit:host-policy",
        },
      };
    },
    subscribe(listener) {
      listeners.add(listener);
      listener({ ...state });
      return () => {
        listeners.delete(listener);
      };
    },
    async connect(scope, signal) {
      if (signal?.aborted) throw cancelled();
      if (active || mediaPending)
        throw new Error("Disconnect voice before opening another session");
      if (!scope.sessionId || options.support(scope) !== "supported")
        throw new Error("Voice permission unavailable");
      const s: Session = {
        scope: Object.freeze({ ...scope }),
        controller: new AbortController(),
        cleanup: [],
        ready: false,
        reconnecting: false,
        talking: false,

        revision: 0,
      };
      active = s;
      const abort = () => {
        void close(s, "off").catch(() => {});
      };
      signal?.addEventListener("abort", abort, { once: true });
      s.cleanup.push(() => signal?.removeEventListener("abort", abort));
      emit({ status: "connecting" });
      try {
        await closing;
        valid(s);
        const consent = await options.consent(s.scope, s.controller.signal);
        valid(s);
        if (consent !== true) throw new Error();
        const grant = await options.grant(s.scope, s.controller.signal);
        valid(s);
        const url = new URL(grant.serverUrl);
        if (
          url.protocol !== "wss:" ||
          url.username ||
          url.password ||
          url.search ||
          url.hash ||
          !grant.token.trim() ||
          !grant.agentIdentity.trim()
        )
          throw new Error();
        const room = (s.room = options.createRoom?.() ?? new Room());
        listen(s, room, grant.agentIdentity);
        await room.connect(url.href, grant.token, { autoSubscribe: false });
        valid(s);
        for (const participant of room.remoteParticipants.values()) {
          if (participant.identity !== grant.agentIdentity) continue;
          for (const pub of participant.audioTrackPublications.values())
            pub.setSubscribed(true);
        }
        if (options.support(s.scope) !== "supported") throw new Error();
        await microphone(s, room, true);
        valid(s);
        s.ready = true;
        update(s);
      } catch {
        if (active !== s && state.status !== "error") throw cancelled();
        await close(s, "error").catch(() => {});
        throw new Error("LiveKit voice connection failed");
      }
    },
    async setMuted(muted) {
      const { s, room } = current();
      if (mediaPending) throw new Error("A microphone change is pending");
      if (room.localParticipant.isMicrophoneEnabled === !muted) return;
      try {
        await microphone(s, room, !muted);
        valid(s);
        update(s);
      } catch {
        if (active !== s) throw cancelled();
        await close(s, "error").catch(() => {});
        throw new Error("Microphone state change failed");
      }
    },
    async interrupt() {
      const { s } = current();
      if (!options.interrupt)
        throw new Error("Speech interruption unsupported");
      try {
        await options.interrupt(s.scope, s.controller.signal);
      } catch {
        throw new Error("Speech interruption failed");
      }
      valid(s);
    },
    async disconnect() {
      if (active) await close(active, "off");
      else {
        await closing;
        if (!active && state.status !== "off") emit({ status: "off" });
      }
    },
  };
}
