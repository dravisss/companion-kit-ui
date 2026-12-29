import { useKitCopy } from "@companion-kit/react";
import { useEffect, useRef, useState } from "react";
import { useCompanion, type MeteredVoiceAdapter } from "@companion-kit/react";
import {
  Mic,
  MicOff,
  PhoneOff,
  Play,
  Pause,
  Trash2,
  Square,
  Circle,
  LoaderCircle,
} from "lucide-react";
import "./mic-check.css";

function Trace({
  voice,
  active,
  onQuiet,
}: {
  voice?: MeteredVoiceAdapter;
  active: boolean;
  onQuiet: (v: boolean) => void;
}) {
  const trUI = useKitCopy();
  const [frames, update] = useState<number[]>([]);
  useEffect(() => {
    update([]);
    onQuiet(false);
    if (!active) return;
    let lastSignal = performance.now(),
      quiet = false;
    const off = voice?.subscribeLevel((v) => {
      update((a) => [...a.slice(-29), v]);
      if (v > 0.04) {
        lastSignal = performance.now();
        if (quiet) {
          quiet = false;
          onQuiet(false);
        }
      }
    });
    const check = setInterval(() => {
      if (!quiet && performance.now() - lastSignal > 3200) {
        quiet = true;
        onQuiet(true);
      }
    }, 500);
    return () => {
      off?.();
      clearInterval(check);
      onQuiet(false);
    };
  }, [voice, active, onQuiet]);
  const max = Math.max(0, ...frames);
  return (
    <div
      className="xp-trace"
      role="meter"
      aria-label={trUI("Sinal do microfone")}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round((frames.at(-1) || 0) * 100)}
      data-signal={max > 0.02}
    >
      {Array.from({ length: 30 }, (_, i) => (
        <i
          key={i}
          style={{
            height: 2 + 26 * Math.sqrt(frames[i + frames.length - 30] || 0),
          }}
        />
      ))}
    </div>
  );
}

function stop(rec?: MediaRecorder) {
  if (rec && rec.state !== "inactive") rec.stop();
}
export function MicCheck({
  stream,
  phrase,
}: {
  stream: MediaStream | null;
  phrase: string;
}) {
  const trUI = useKitCopy();
  const { voice, audioState, scope, audioAllowed } = useCompanion();
  const state = audioState.status,
    live = state === "listening",
    muted = state === "muted",
    waiting = state === "connecting",
    failed = state === "error";
  const [recording, setRecording] = useState(false),
    [clip, setClip] = useState(""),
    [time, setTime] = useState(0),
    [playing, setPlaying] = useState(false),
    [issue, warn] = useState("");
  const [quiet, setQuiet] = useState(false);
  const [duration, setDuration] = useState(0),
    [elapsed, setElapsed] = useState(0);
  const unsupported =
    typeof navigator.mediaDevices?.getUserMedia !== "function" ||
    typeof AudioContext === "undefined";
  const recorder = useRef<MediaRecorder | null>(null),
    audio = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const player = audio.current;
    return () => {
      player?.pause();
      if (clip) URL.revokeObjectURL(clip);
    };
  }, [clip]);
  useEffect(() => {
    function hide() {
      if (document.visibilityState === "hidden") {
        audio.current?.pause();
        void voice?.disconnect().catch(() => {});
      }
    }
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      const r = recorder.current;
      recorder.current = null;
      if (r) stop(r);
    };
  }, [voice]);
  useEffect(() => {
    if (!live && recorder.current) stop(recorder.current);
    if ((live || waiting) && audio.current) audio.current.pause();
  }, [live, waiting]);
  useEffect(() => {
    if (!recording) return;
    const start = performance.now();
    const tick = setInterval(
      () => setTime(Math.min(10, (performance.now() - start) / 1000)),
      100,
    );
    const limit = setTimeout(() => stop(recorder.current ?? undefined), 10000);
    return () => {
      clearInterval(tick);
      clearTimeout(limit);
    };
  }, [recording]);
  function record() {
    if (!stream || !live || recorder.current) return;
    warn("");
    try {
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      rec.onerror = () => {
        if (recorder.current === rec) {
          recorder.current = null;
          setRecording(false);
          void close();
          warn("Falha na gravação. Tente de novo.");
        }
      };
      const began = performance.now();
      rec.onstop = () => {
        if (recorder.current !== rec) return;
        recorder.current = null;
        setRecording(false);
        void close();
        setDuration((performance.now() - began) / 1000);
        setElapsed(0);
        if (!chunks.length) {
          warn("Trecho vazio. Grave novamente.");
          return;
        }
        setClip(URL.createObjectURL(new Blob(chunks, { type: rec.mimeType })));
      };
      rec.start();
      recorder.current = rec;
      setTime(0);
      setRecording(true);
    } catch {
      void close();
      warn("Este navegador não conseguiu gravar o teste.");
    }
  }
  async function connect() {
    warn("");
    try {
      await voice?.connect(scope);
    } catch (e) {
      warn(
        e instanceof DOMException && e.name === "NotAllowedError"
          ? "Permita o microfone no navegador ou use a simulação."
          : "Confira a entrada de áudio e tente de novo.",
      );
    }
  }
  const close = () =>
    voice
      ?.disconnect()
      .catch(() => warn("Não foi possível desligar o microfone."));
  async function listen() {
    if (!audio.current) return;
    if (playing) {
      audio.current.pause();
      return;
    }
    warn("");
    try {
      if (live || muted) await voice?.disconnect();
      await audio.current?.play();
    } catch {
      warn("Não foi possível ouvir o trecho. Grave novamente.");
    }
  }
  return (
    <section
      className="xp-mic"
      aria-label={trUI("Teste de microfone")}
      data-state={state}
    >
      <div className="xp-mic-copy">
        <strong role="status">
          {trUI.label(
            recording
              ? "Gravando teste"
              : playing
                ? "Reproduzindo teste"
                : waiting
                  ? "Aguardando permissão"
                  : failed
                    ? "Microfone indisponível"
                    : muted
                      ? "Microfone silenciado"
                      : live
                        ? "Microfone ativo"
                        : clip
                          ? "Teste em memória"
                          : "Teste de voz",
          )}
        </strong>
        <span>
          {issue ? (
            <span role="alert">{trUI.sample(issue)}</span>
          ) : live && quiet ? (
            <span role="status">
              {trUI("Sem sinal. Confira a entrada de áudio.")}
            </span>
          ) : clip ? (
            "Ao sair deste app, o trecho será apagado."
          ) : waiting ? (
            "Aceite ou recuse no navegador."
          ) : live ? (
            "“" + phrase + "”"
          ) : muted ? (
            "Reative para medir a entrada."
          ) : failed ? (
            "Verifique a permissão e o dispositivo."
          ) : unsupported ? (
            "Use um navegador com microfone em localhost ou HTTPS."
          ) : !audioAllowed ? (
            "Verificando entrada de áudio…"
          ) : (
            "Áudio local, sem envio nem transcrição."
          )}
        </span>
      </div>
      {(live || muted) && (
        <Trace
          voice={voice as MeteredVoiceAdapter}
          active={live}
          onQuiet={setQuiet}
        />
      )}
      {clip && (
        <div className="xp-listen">
          <progress
            aria-label={trUI("Reprodução do teste")}
            value={Math.min(elapsed, duration)}
            max={duration || 1}
          />
          <span>
            {trUI.sample(elapsed.toFixed(1).replace(".", ","))} /{" "}
            {trUI.sample(duration.toFixed(1).replace(".", ","))} {trUI("s")}
          </span>
        </div>
      )}
      <div className="xp-mic-actions">
        {clip && (
          <>
            <audio
              src={clip}
              ref={audio}
              onTimeUpdate={(e) => setElapsed(e.currentTarget.currentTime)}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onEnded={() => {
                setPlaying(false);
                setElapsed(duration);
              }}
            />
            <button className="xp-mic-primary" onClick={listen}>
              {playing ? <Pause /> : <Play />}
              {trUI.label(playing ? "Pausar" : "Ouvir teste")}
            </button>
            <button
              aria-label={trUI("Apagar teste")}
              title={trUI("Apagar teste")}
              onClick={() => {
                audio.current?.pause();
                setClip("");
                setPlaying(false);
                warn("");
              }}
            >
              <Trash2 />
            </button>
          </>
        )}
        {!clip && live && stream && typeof MediaRecorder !== "undefined" && (
          <button
            data-recording={recording}
            onClick={() =>
              recording ? stop(recorder.current ?? undefined) : record()
            }
          >
            {recording ? (
              <>
                <Square />
                {trUI("Parar ·")}{" "}
                <span aria-hidden>
                  {Math.ceil(10 - time)} {trUI("s")}
                </span>
              </>
            ) : (
              <>
                <Circle />
                {trUI("Gravar até 10 s")}
              </>
            )}
          </button>
        )}
        {(live || muted) && (
          <button
            aria-label={trUI.label(
              muted ? "Reativar entrada" : "Silenciar entrada",
            )}
            title={trUI.label(muted ? "Reativar entrada" : "Silenciar entrada")}
            onClick={() =>
              void voice
                ?.setMuted(!muted)
                .catch(() => warn("Confira o microfone."))
            }
          >
            {muted ? <MicOff /> : <Mic />}
          </button>
        )}
        {live || muted || waiting ? (
          <button
            title={trUI("Encerrar microfone")}
            aria-label={trUI.label(
              waiting ? "Cancelar ativação do microfone" : "Encerrar microfone",
            )}
            onClick={close}
          >
            {waiting ? <LoaderCircle /> : <PhoneOff />}
            {trUI.sample(waiting && "Cancelar")}
          </button>
        ) : (
          !clip &&
          !unsupported && (
            <button
              className="xp-mic-primary"
              disabled={!audioAllowed}
              onClick={connect}
            >
              <Mic />
              {trUI.label(failed ? "Tentar novamente" : "Ativar microfone")}
            </button>
          )
        )}
      </div>
    </section>
  );
}
