import { useKitCopy } from "@companion-kit/react";
import { SidebarSwitch, sidebarViews as views } from "./sidebar-switch";
import { useState } from "react";
import {
  NavigationSidebar,
  sidebarExamples,
  type SidebarItem,
  type SidebarLayout,
  sidebarLayouts,
  ChoicePicker,
  ContextMeter,
  useCompanion,
  companionThemes,
  TaskList,
  TaskQueue,
  MessageRevision,
  ResponseComparison,
} from "@companion-kit/react";
import { PanelLeft, LayoutList, Activity, X } from "lucide-react";
export const organizations = {
  history: "Histórico",
  project: "Projetos",
  priority: "Prioridades",
  bot: "Bots e canais",
} as const;
const families = {
  ...organizations,
  tasks: "Tarefas",
  meter: "Contexto",
  revision: "Editar mensagem",
  compare: "Comparar respostas",
};
const layouts = {
  side: ["Compacta", "Com prévias"],
  tasks: ["Lista", "Fila"],
  meter: ["Barra", "Anel", "Compacto"],
  revision: ["Painel", "Em linha"],
  compare: ["Colunas", "Pilha"],
};
const states = {
  side: ["Normal", "Vazio", "Carregando", "Erro"],
  tasks: ["Normal", "Vazio"],
  meter: ["Normal", "Quase cheio", "Excedido", "Desconhecido"],
  revision: ["Normal", "Enviando", "Bloqueado"],
  compare: ["Normal", "Vazio"],
};
type Scene = readonly [string, string, unknown, string, string, string, string];
export function fixture(scene: Scene) {
  const content: Record<string, string[][]> = {
    ide: [
      ["Verificar normalização", "O caso vazio ainda precisa de cobertura."],
      ["Validar a importação", "Conferindo os tipos das colunas."],
      ["Falha no carregamento", "A mensagem agora mostra o arquivo afetado."],
      ["Cobertura do módulo", "O caminho de erro também está coberto."],
      ["Aprovar a migração", "Revise a mudança de esquema local."],
      ["Gerar documentação", "Lendo os exemplos da API."],
      ["Contrato da API", "O tipo de resposta foi atualizado."],
    ],
    projects: [
      ["Revisar o escopo", "Escolha quais entregas entram no ciclo."],
      ["Mapear bloqueios", "Cruzei três dependências entre equipes."],
      ["Fechar a pauta", "O encontro ficou com três temas."],
      ["Plano da semana", "A lista de entregas foi ordenada."],
      ["Aprovar o roteiro", "Confira as perguntas antes das entrevistas."],
      ["Preparar a mostra", "Separando as imagens por autor."],
      ["Retrospectiva", "Duas ações passaram para o próximo ciclo."],
    ],
  };
  const specific = content[scene[0]];
  if (specific)
    return sidebarExamples.map((row, i) => ({
      ...row,
      title: specific[i][0],
      note: specific[i][1],
      project: (scene[0] === "ide"
        ? ["Estuary", "Importador", "Portal"]
        : ["Ciclo atual", "Pesquisa", "Exposição"])[i % 3],
      channel:
        scene[0] === "ide"
          ? ["testes", "dados", "interface", "testes", "dados", "docs", "docs"][
              i
            ]
          : row.channel,
    }));

  return sidebarExamples.map((row, i) =>
    i === 0
      ? { ...row, title: scene[3], project: scene[1], note: scene[6] }
      : row,
  );
}
export function Variations({
  scene,
  start,
  visible,
  close,
  open,
}: {
  scene: Scene;
  start: string;
  visible: boolean;
  close: () => void;
  open: () => void;
}) {
  const trUI = useKitCopy();
  const c = useCompanion();
  const [kind, choose] = useState(start),
    [layout, show] = useState(() =>
      location.hash.split("/")[4] === "detail" ? 1 : 0,
    ),
    [state, set] = useState(0);
  const group = (views[kind] ? "side" : kind) as keyof typeof states;
  const [options, organize] = useState<Record<string, SidebarLayout>>(() => {
    const v = location.hash.split("/")[3];
    return v && views[start] && Object.hasOwn(sidebarLayouts[views[start]], v)
      ? { [start]: v as SidebarLayout }
      : {};
  });
  const [pins, pin] = useState<Record<string, boolean>>({});
  const [priorityOrder, reorder] = useState<string[]>([]);
  const seed = fixture(scene);
  const items: SidebarItem[] = [
    ...c.threads
      .filter((t) => !seed.some((i) => i.id === t.scope.sessionId))
      .map((t) => ({
        ...seed[0],
        id: t.scope.sessionId,
        title: t.title,
        pinned: false,
        time: "agora",
        note: "Conversa de " + scene[1],
        status:
          t.runStatus === "running"
            ? ("running" as const)
            : t.runStatus === "waiting"
              ? ("waiting" as const)
              : !t.runStatus
                ? ("idle" as const)
                : ("done" as const),
      })),
    ...seed,
  ].map((i) => ({ ...i, pinned: pins[i.id] ?? i.pinned }));
  function change(next: string) {
    if (!views[kind] || !views[next]) {
      show(0);
      set(0);
    }
    choose(next);
  }
  const choices = (list: string[]) =>
    list.map((label, i) => ({ id: String(i), label }));
  return (
    <aside
      hidden={!visible}
      className="xp-variants"
      aria-label={trUI("Variações")}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !e.defaultPrevented) close();
      }}
    >
      <div className="xp-v-tools">
        <ChoicePicker
          title={trUI("Componente")}
          value={kind}
          glyph={PanelLeft}
          onSelect={change}
          fallback={Object.entries(families).map(([id, label]) => ({
            id,
            label: views[id] ? "Sidebar · " + label : label,
            description: views[id] ? "Sidebar" : "Componente",
          }))}
          searchable={false}
        />
        <button
          className="xp-v-close"
          aria-label={trUI("Fechar variações")}
          onClick={close}
        >
          <X size={16} />
        </button>
        <div>
          <ChoicePicker
            title={trUI("Apresentação")}
            glyph={LayoutList}
            value={String(layout)}
            onSelect={(s) => show(Number(s))}
            fallback={choices(layouts[group])}
            searchable={false}
          />
          <ChoicePicker
            title={trUI("Estado")}
            glyph={Activity}
            value={String(state)}
            onSelect={(s) => set(Number(s))}
            fallback={choices(states[group])}
            searchable={false}
          />
        </div>
        {group === "side" && (
          <SidebarSwitch
            view={views[kind]}
            value={options[kind]}
            change={(id) => organize({ ...options, [kind]: id })}
          />
        )}
      </div>
      <div
        className="xp-v-body"
        style={c.theme === "inherit" ? undefined : (companionThemes[c.theme] as React.CSSProperties)}
        data-ck-skin={c.theme}
      >
        {group === "side" ? (
          <NavigationSidebar
            view={views[kind]}
            layout={options[kind]}
            state={(["ready", "empty", "loading", "error"] as const)[state]}
            onRetry={() => set(0)}
            presentation={layout ? "detail" : "compact"}
            items={items}
            value={c.scope.sessionId}
            onPin={(i, bool) => pin({ ...pins, [i.id]: bool })}
            order={priorityOrder}
            onOrderChange={reorder}
            onSelect={(i) => {
              c.select({ ...c.scope, sessionId: i.id });
              open();
            }}
            onCreate={async () => {
              if (await c.create()) {
                set(0);
                open();
              }
            }}
          />
        ) : group === "meter" ? (
          <ContextMeter
            presentation={(["bar", "ring", "compact"] as const)[layout]}
            limit={4096}
            used={[1140, 3900, 4600, null][state]}
            estimated
          />
        ) : group === "tasks" ? (
          layout ? (
            <TaskQueue demo tasks={state ? [] : undefined} />
          ) : (
            <TaskList demo tasks={state ? [] : undefined} />
          )
        ) : group === "revision" ? (
          <MessageRevision demo
            presentation={layout ? "inline" : "panel"}
            disabled={state === 2}
            pending={state === 1}
          />
        ) : (
          <ResponseComparison demo
            presentation={layout ? "stacked" : "columns"}
            responses={state ? [] : undefined}
          />
        )}
      </div>
    </aside>
  );
}
