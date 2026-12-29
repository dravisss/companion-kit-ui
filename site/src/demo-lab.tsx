import { useKitCopy } from "@companion-kit/react";
import { useState, useRef, useEffect } from "react";
import {
  Check,
  Copy,
  Pause,
  Play,
  CalendarPlus,
  Undo2,
  Blocks,
} from "lucide-react";
import {
  ChoicePicker,
  characterNames,
  characterDescriptions,
  ProceduralMascot,
  ActivityIndicator,
  ScheduledTasks,
  type ScheduledWork,
  type MascotState,
  type CharacterId,
} from "@companion-kit/react";
import matrix from "./study-fixtures.json";
import "./demo-lab.css";

function useLocal<T>(key: string, initial: T) {
  const [value, set] = useState<T>(() => {
    try {
      return JSON.parse(sessionStorage.getItem(key) ?? "null") ?? initial;
    } catch {
      return initial;
    }
  });
  const [stored, mark] = useState(true);
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
      mark(true);
    } catch {
      mark(false);
    }
  }, [key, value]);
  return [value, set, stored] as const;
}

const backgrounds = [
  ["Papel", "#fbf6e8"],
  ["Carvão", "#22242b"],
  ["Sálvia", "#c4d4bc"],
  ["Coral", "#fa8765"],
];
const poses: [MascotState, string][] = [
  ["idle", "Repouso"],
  ["listening", "Escuta"],
  ["thinking", "Análise"],
  ["working", "Execução"],
  ["approval", "Decisão"],
  ["error", "Falha"],
  ["done", "Conclusão"],
];
const initial = {
  artist: "bot" as CharacterId,
  pose: "working" as MascotState,
  ink: 0,
  paused: false,
};
export function StudioDemo() {
  const trUI = useKitCopy();
  const [edition, change, stored] = useLocal("ck8.studio", initial);
  const { artist, pose, ink, paused } = edition;
  const [notice, say] = useState("");
  const code =
    '<ProceduralMascot character="' +
    artist +
    '" state="' +
    pose +
    '" size={236}' +
    (paused ? " paused" : "") +
    " />";
  const name = characterNames[artist];
  function update(patch: Partial<typeof initial>) {
    change((old) => ({ ...old, ...patch }));
    say("");
  }
  return (
    <section className="d8-studio" aria-label={trUI("Estudo do personagem")}>
      <div
        className="d8-board"
        style={{
          background: backgrounds[ink][1],
          color: ink === 1 ? "#fff" : "#222",
        }}
      >
        <div className="d8-row">
          <span>{trUI.sample(name)}</span>
          <button
            type="button"
            className="d8-quiet"
            onClick={() => update({ paused: !paused })}
          >
            {paused ? <Play /> : <Pause />}
            {trUI.label(paused ? "Animar" : "Pausar")}
          </button>
        </div>
        <div className="d8-specimen">
          <ProceduralMascot
            character={artist}
            state={pose}
            paused={paused}
            size={236}
          />
          <small>{trUI("236 px")}</small>
        </div>
        <div className="d8-scales">
          {[24, 40, 72].map((size) => (
            <div key={size}>
              <ProceduralMascot
                decorative
                character={artist}
                size={size}
                state={pose}
                paused={paused}
              />
              <small>
                {size} {trUI("px")}
              </small>
            </div>
          ))}
        </div>
      </div>
      <div className="d8-settings">
        <div className="d8-row">
          <h2>{trUI.sample(name)}</h2>
          <ActivityIndicator state={pose} />
        </div>
        <p>{trUI.sample(characterDescriptions[artist])}</p>
        <div className="d8-cast" role="group" aria-label={trUI("Personagem")}>
          {(Object.keys(characterNames) as CharacterId[]).map((id) => (
            <button
              type="button"
              key={id}
              onClick={() => update({ artist: id })}
              aria-pressed={artist === id}
              title={trUI.label(characterNames[id])}
              aria-label={trUI.label(characterNames[id])}
            >
              <ProceduralMascot character={id} size={38} paused decorative />
            </button>
          ))}
        </div>
        <fieldset>
          <legend>{trUI("Expressão")}</legend>
          {poses.map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={pose === id}
              onClick={() => update({ pose: id })}
            >
              {trUI.sample(label)}
            </button>
          ))}
        </fieldset>
        <fieldset className="d8-palette">
          <legend>{trUI("Fundo da prova")}</legend>
          {backgrounds.map(([label, color], i) => (
            <button
              key={label}
              aria-pressed={ink === i}
              aria-label={trUI.label(label)}
              title={trUI.label(label)}
              style={{ background: color, color: i === 1 ? "white" : "#222" }}
              onClick={() => update({ ink: i })}
            >
              {ink === i && <Check />}
            </button>
          ))}
          <span>{trUI.sample(backgrounds[ink][0])}</span>
        </fieldset>
        <code>{code}</code>
        <div className="d8-row">
          <button
            className="d8-action"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(code);
                say("Código copiado.");
              } catch {
                say("Selecione o código acima para copiar.");
              }
            }}
          >
            <Copy />
            {trUI("Copiar JSX")}
          </button>
          <button className="d8-quiet" onClick={() => update(initial)}>
            {trUI("Restaurar")}
          </button>
        </div>
        <small role="status">
          {trUI.label(
            stored
              ? notice
              : "A configuração só dura enquanto esta tela estiver aberta.",
          )}
        </small>
      </div>
    </section>
  );
}

const queue = [
  "bloco-agent-workspace",
  "fullscreen-workspace",
  "scheduled-tasks",
  "agent-memory",
  "approval-card",
  "microphone-control",
  "execution-plan",
  "agent-selector",
].map((id) => {
  const entry = matrix.find((item) => item.id === id)!;
  return id === "fullscreen-workspace"
    ? {
        ...entry,
        check:
          "Abra a tela cheia, escolha Pedra Alta e pressione Esc. Ao reabrir, confira se a seleção foi mantida.",
      }
    : entry;
});
function nextDay() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
type Review = ScheduledWork & { slug: string };
export function AgendaDemo() {
  const trUI = useKitCopy();
  const [state, set, stored] = useLocal("ck8.mobile", {
    slug: queue[0].id,
    day: nextDay(),
    hour: "09:00",
    rows: [] as Review[],
  });
  const { slug, day, hour, rows } = state;
  const current = queue.find((row) => row.id === slug) ?? queue[0];
  const [notice, say] = useState("");
  const [removed, remember] = useState<Review>();
  const schedule = useRef<HTMLDivElement>(null);
  const local = day + "T" + hour;
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const taken = rows.some((row) => row.local === local);
  return (
    <div className="d8-agenda">
      <section>
        <h2>{trUI("Qual interação testar?")}</h2>
        <ChoicePicker
          className="d8-picker"
          title={trUI("Componente para testar")}
          glyph={Blocks}
          fallback={queue.map((item) => ({
            id: item.id,
            label: item.name,
            description: item.check,
          }))}
          value={slug}
          onSelect={(slug) => {
            set({ ...state, slug });
            say("");
          }}
        />
        <p>{trUI.sample(current.check)}</p>
        <a href={"#" + current.id}>
          {trUI("Abrir")} {trUI.sample(current.name)} ↗
        </a>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (taken || !day || !hour) return;
            const instant = new Date(local);
            if (
              !Number.isFinite(instant.valueOf()) ||
              instant.getHours() !== Number(hour.slice(0, 2)) ||
              instant.getMinutes() !== Number(hour.slice(-2)) ||
              instant.getDate() !== Number(day.slice(-2))
            ) {
              say(
                "Esse horário não existe no fuso local. Escolha outro horário.",
              );
              return;
            }
            if (instant.valueOf() <= Date.now()) {
              say("Escolha uma data e hora futuras.");
              return;
            }
            const added = {
              id: local,
              local,
              slug,
              title: current.name,
              timeZone: zone,
            };
            set({
              ...state,
              rows: [...rows, added].sort((a, b) =>
                a.local.localeCompare(b.local),
              ),
            });
            say("Revisão adicionada à agenda local.");
            remember(undefined);
            requestAnimationFrame(() => schedule.current?.focus());
          }}
        >
          <label>
            {trUI("Data")}
            <input
              type="date"
              required
              value={day}
              onChange={(e) => {
                set({ ...state, day: e.target.value });
                say("");
              }}
            />
          </label>
          <label>
            {trUI("Horário")}
            <input
              type="time"
              required
              value={hour}
              onChange={(e) => {
                set({ ...state, hour: e.target.value });
                say("");
              }}
            />
          </label>
          <small>
            {trUI("Horário local ·")} {trUI.sample(zone.replaceAll("_", " "))}
          </small>
          <button type="submit" disabled={taken} className="d8-action">
            <CalendarPlus />
            {trUI("Agendar revisão")}
          </button>
        </form>
        <p role="status">
          {trUI.label(
            taken
              ? "Horário reservado. Escolha outro para agendar mais uma revisão."
              : notice,
          )}
        </p>
      </section>
      <div ref={schedule} tabIndex={-1} className="d8-planner">
        <div className="d8-row">
          <strong>{trUI("Minha agenda")}</strong>
          <span>
            {rows.filter((row) => !row.paused).length} {trUI("em aberto")}
          </span>
        </div>
        {!rows.length && (
          <p>{trUI("Escolha uma verificação e reserve o primeiro horário.")}</p>
        )}
        {rows.map((row) => (
          <section key={row.id} className="d8-slot">
            <ScheduledTasks
              scheduled={[row]}
              confirmation={
                row.paused
                  ? "Revisão retomada nesta aba."
                  : "Revisão pausada nesta aba."
              }
              onPauseChange={(id, paused) =>
                set((prev) => ({
                  ...prev,
                  rows: prev.rows.map((r) =>
                    r.id === id ? { ...r, paused } : r,
                  ),
                }))
              }
            />
            <div className="d8-row">
              <a href={"#" + row.slug}>{trUI("Abrir teste ↗")}</a>
              <button
                type="button"
                className="d8-quiet"
                aria-label={trUI.label(
                  "Remover " + row.title + " " + row.local,
                )}
                onClick={() => {
                  remember(row);
                  set({ ...state, rows: rows.filter((x) => x.id !== row.id) });
                  say("");
                }}
              >
                {trUI("Remover")}
              </button>
            </div>
          </section>
        ))}
        {removed && (
          <div className="d8-row">
            <small>{trUI("Revisão removida")}</small>
            <button
              className="d8-quiet"
              onClick={() => {
                set({
                  ...state,
                  rows: [...rows, removed].sort((a, b) =>
                    a.local.localeCompare(b.local),
                  ),
                });
                remember(undefined);
              }}
            >
              <Undo2 />
              {trUI("Desfazer")}
            </button>
          </div>
        )}
        <small>
          {trUI.label(
            stored
              ? "Nesta aba, sem notificações ou sincronização externa."
              : "Armazenamento indisponível. A agenda não será guardada.",
          )}
        </small>
      </div>
    </div>
  );
}
