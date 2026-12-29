"use client";
import { useEffect, useMemo, useState } from "react";
import {
  scopeKey,
  type Scope,
  type VoiceAdapter,
  type VoiceState,
} from "@companion-kit/core";
import type { MeteredVoiceAdapter } from "./realtime";
const idle: VoiceState = { status: "off" };
type Simulatable = VoiceAdapter & { simulateReply?: () => void };
type SessionVoice = VoiceAdapter & Partial<Pick<MeteredVoiceAdapter, "subscribeLevel">>;
function synthetic(): Simulatable {
  const listeners = new Set<(s: VoiceState) => void>();
  let value = idle;
  function notify(status: VoiceState["status"]) {
    value = { status };
    for (const fn of listeners) fn(value);
  }
  return {
    id: "companion-voice-fixture",
    async capabilities() {
      return { voice: { support: "supported", source: "simulação local" } };
    },
    subscribe(fn) {
      listeners.add(fn);
      fn(value);
      return () => listeners.delete(fn);
    },
    async connect(scope, signal) {
      if (!signal?.aborted) notify("listening");
    },
    async disconnect() {
      notify("off");
    },
    async setMuted(muted) {
      if (value.status !== "off") notify(muted ? "muted" : "listening");
    },
    simulateReply() {
      if (value.status === "listening") {
        value = {
          status: "speaking",
          transcript: "Encontrei três decisões nas atas.",
        };
        for (const fn of listeners) fn(value);
      } else if (value.status === "speaking") notify("listening");
    },
    async interrupt() {
      if (value.status === "speaking") notify("listening");
    },
  };
}
/** Media belongs to the session. Only tear down a connection opened by this controller. */
export function useSessionAudio(
  scope: Scope,
  provided: VoiceAdapter | undefined,
  fixture: boolean,
  available: boolean,
) {
  const key = scopeKey(scope);
  const source = useMemo(
    () => provided ?? (fixture ? synthetic() : undefined),
    [provided, fixture, key],
  );
  const [state, set] = useState<VoiceState>(idle);
  const [allowed, allow] = useState(false);
  const owner = useMemo(
    () => ({ token: undefined as AbortController | undefined }),
    [key, source],
  );
  const voice = useMemo<SessionVoice | undefined>(() => {
    if (!source) return;
    const metered = source as Partial<MeteredVoiceAdapter>;
    let latest = idle;
    return {
      id: source.id,
      simulateReply: (source as Simulatable).simulateReply?.bind(source),
      capabilities: (s) => source.capabilities(s),
      subscribe(fn) {
        fn(latest);
        return source.subscribe((s) => {
          // A device can end without a disconnect request. Ignore the initial
          // snapshot when a new panel subscribes to a pending connection.
          if ((s.status === "error" || s.status === "off") &&
              latest.status !== "off" && latest.status !== "error") {
            owner.token = undefined;
          }
          latest = s;
          fn(s);
        });
      },
      ...(metered.subscribeLevel
        ? { subscribeLevel: metered.subscribeLevel.bind(source) }
        : {}),
      async connect(s) {
        if (scopeKey(s) !== key || owner.token) return;
        const token = new AbortController();
        owner.token = token;
        try {
          await source.connect(s, token.signal);
        } catch (error) {
          if (owner.token === token) owner.token = undefined;
          token.abort();
          throw error;
        }
      },
      async disconnect() {
        owner.token?.abort();
        owner.token = undefined;
        await source.disconnect();
      },
      setMuted: (m) => source.setMuted(m),
      interrupt: () => source.interrupt(),
    };
  }, [source, key, owner]);
  useEffect(() => {
    set(idle);
    allow(false);
    if (!voice || !available) return;
    let live = true;
    const stop = voice.subscribe((s) => {
      if (live) set(s);
    });
    void voice
      .capabilities(scope)
      .then((c) => {
        if (live) allow(c.voice?.support === "supported");
      })
      .catch(() => {});
    return () => {
      live = false;
      stop();
      if (owner.token) void voice.disconnect().catch(() => {});
    };
  }, [voice, key, available, owner]);
  return {
    voice: available ? voice : undefined,
    audioState: available ? state : idle,
    audioAllowed: allowed && available,
  };
}
