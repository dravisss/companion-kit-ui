import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { createLocalVoiceAdapter } from "../packages/react/src/local-voice";

const scope = { sessionId: "local" };

function device() {
  const track = Object.assign(new EventTarget(), {
    enabled: true,
    readyState: "live",
    muted: false,
    stop() {
      this.readyState = "ended";
    },
  });
  const stream = {
    getTracks: () => [track],
    getAudioTracks: () => [track],
  } as unknown as MediaStream;
  return { track, stream };
}

function audio(t: TestContext, request: () => Promise<MediaStream>) {
  let sample = 0;
  let tick = 0;
  let next = 0;
  const frames = new Map<number, FrameRequestCallback>();
  const contexts: Context[] = [];
  class Context extends EventTarget {
    state = "running";
    constructor() {
      super();
      contexts.push(this);
    }
    async close() {
      this.state = "closed";
    }
    createMediaStreamSource() {
      return { connect() {}, disconnect() {} };
    }
    createAnalyser() {
      return {
        fftSize: 0,
        getFloatTimeDomainData(data: Float32Array) {
          data.fill(sample);
        },
      };
    }
  }
  function replace(name: string, value: unknown) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { value, configurable: true });
    t.after(() => {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    });
  }
  replace("navigator", { mediaDevices: { getUserMedia: request } });
  replace("AudioContext", Context);
  replace("requestAnimationFrame", (fn: FrameRequestCallback) => {
    frames.set(++next, fn);
    return next;
  });
  replace("cancelAnimationFrame", (id: number) => frames.delete(id));
  return {
    frames,
    contexts,
    play(value: number) {
      sample = value;
      tick += 50;
      const pending = [...frames.values()];
      frames.clear();
      pending.forEach((fn) => fn(tick));
    },
  };
}

test("fala baixa, silêncio, mute e encerramento sem manter o medidor em execução", async (t) => {
  const { track, stream } = device();
  const clock = audio(t, async () => stream);
  const events: string[] = [];
  const adapter = createLocalVoiceAdapter({
    onStream(value) {
      events.push((value ? "open" : "release") + "-" + track.readyState);
    },
  });
  const levels: number[] = [];
  const unsubscribe = adapter.subscribeLevel((v) => levels.push(v));
  await adapter.connect(scope);
  await assert.rejects(adapter.connect(scope), /já está em uso/);
  clock.play(0);
  assert.equal(levels.at(-1), 0);
  clock.play(0.01);
  const quiet = levels.at(-1)!;
  assert(quiet > 0.1 && quiet < 0.6);
  clock.play(0.3);
  assert(levels.at(-1)! > quiet);
  for (let i = 0; i < 10; i++) clock.play(0);
  assert.equal(levels.at(-1), 0);
  clock.play(0.3);
  await adapter.setMuted(true);
  assert.equal(track.enabled, false);
  assert.equal(levels.at(-1), 0);
  assert.equal(clock.frames.size, 0);
  await adapter.setMuted(false);
  assert.equal(track.enabled, true);
  clock.play(0.04);
  assert(levels.at(-1)! > 0);
  unsubscribe();
  assert.equal(clock.frames.size, 0);
  await adapter.disconnect();
  await adapter.disconnect();
  assert.deepEqual(events, ["open-live", "release-live"]);
  assert.equal(track.readyState, "ended");
  assert.equal(clock.contexts[0].state, "closed");
});

test(
  "cancelar antes da permissão libera a interface e descarta a resposta atrasada",
  { timeout: 2000 },
  async (t) => {
    const first = device(),
      second = device();
    let grant!: (input: MediaStream) => void;
    let n = 0;
    const clock = audio(t, () =>
      ++n === 1
        ? new Promise<MediaStream>((resolve) => {
            grant = resolve;
          })
        : Promise.resolve(second.stream),
    );
    const controller = new AbortController();
    const seen: (MediaStream | null)[] = [];
    const adapter = createLocalVoiceAdapter({ onStream: (s) => seen.push(s) });
    const opening = adapter.connect(scope, controller.signal);
    controller.abort();
    await opening;
    assert.equal(clock.contexts[0].state, "closed");
    await adapter.connect(scope);
    grant(first.stream);
    await Promise.resolve();
    assert.equal(first.track.readyState, "ended");
    assert.equal(second.track.readyState, "live");
    assert.deepEqual(seen, [second.stream]);
    await adapter.disconnect();
    assert.equal(second.track.readyState, "ended");
  },
);

test("recusa, perda do dispositivo e nova conexão usam sessões isoladas", async (t) => {
  const first = device(),
    second = device();
  let n = 0;
  const clock = audio(t, async () => {
    if (++n === 1) throw new DOMException("permission", "NotAllowedError");
    return n === 2 ? first.stream : second.stream;
  });
  const status: string[] = [];
  const adapter = createLocalVoiceAdapter();
  adapter.subscribe((s) => status.push(s.status));
  await assert.rejects(adapter.connect(scope), { name: "NotAllowedError" });
  assert.equal(status.at(-1), "error");
  assert.equal(clock.contexts[0].state, "closed");
  await adapter.connect(scope);
  first.track.dispatchEvent(new Event("ended"));
  assert.equal(status.at(-1), "error");
  assert.equal(clock.contexts[1].state, "closed");
  await adapter.connect(scope);
  first.track.dispatchEvent(new Event("ended"));
  assert.equal(status.at(-1), "listening");
  clock.contexts[2].state = "suspended";
  clock.contexts[2].dispatchEvent(new Event("statechange"));
  assert.equal(status.at(-1), "error");
  assert.equal(second.track.readyState, "ended");
  assert.equal(clock.frames.size, 0);
});
