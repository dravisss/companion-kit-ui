import { useKitCopy } from "@companion-kit/react";
import { roundCase } from "./team-cases";
import { sceneTime } from "./team-work";
import {
  useEffect,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import {
  BotCoordination,
  type BotDialogMessage,
  type ChannelPolicy,
  type CoordinationAction,
  type CoordinationPhase,
} from "@companion-kit/react";
import { useTeamLab, type LabCommand } from "./team-lab-context";
import type { TeamState } from "./team-demo";

export type Round = {
  policy: ChannelPolicy;
  phase: CoordinationPhase;
  step: number;
  caseIndex?: number;
  agents: string[];
  id: string;
  lastId?: string;
  approved?: string;
  approvedId?: string;
  version: number;
  beforeCancel?: CoordinationPhase;
  deferred?: boolean;
};
type Props = {
  s: TeamState;
  set: Dispatch<SetStateAction<TeamState>>;
  thread: string;
  launch: boolean;
  featured: boolean;
  children?: ReactNode;
  footer?: boolean;
};
type Event = CoordinationAction | "tick";
export function eligible(s: TeamState, id: string) {
  const channel = s.customChannels.find((c) => c.id === id);
  return s.bots.filter(
    (b) =>
      channel?.memberIds.includes(b.id) &&
      s.connections[b.id] !== false &&
      !s.askSource[b.id],
  );
}
function reviewers(bots: ReturnType<typeof eligible>, lead: string) {
  return bots.filter((b) => b.id !== lead).slice(0, 2);
}
export function initial(lead: string, launch: boolean): Round {
  return {
    policy: { lead, parallel: launch },
    phase: "idle",
    step: 0,
    agents: [],
    id: "",
    version: 0,
  };
}
const finished = (phase: CoordinationPhase) =>
  ["idle", "done", "cancelled"].includes(phase);
export function progress(
  s: TeamState,
  id: string,
  launch: boolean,
  action: Event,
  current: Round,
  stamp: string,
  time: string,
  request?: { text: string; lead: string; replyTo?: string },
): TeamState {
  const saved = s.rounds[id] ?? current;
  if (
    saved.id !== current.id ||
    saved.phase !== current.phase ||
    saved.step !== current.step ||
    saved.version !== current.version
  )
    return s;
  const r = { ...saved, deferred: false };
  const members = eligible(s, id);
  const rows: BotDialogMessage[] = [];
  if (action === "start") {
    if (request) r.policy = { ...r.policy, lead: request.lead };
    if (
      !finished(r.phase) ||
      members.length < 3 ||
      !members.some((b) => b.id === r.policy.lead)
    )
      return s;
    r.agents = [
      r.policy.lead,
      ...reviewers(members, r.policy.lead).map((b) => b.id),
    ];
    r.caseIndex = saved.id ? ((saved.caseIndex ?? 0) + 1) % 3 : 0;
    r.beforeCancel = undefined;
    r.approved = undefined;
    r.approvedId = undefined;
    r.step = 0;
    r.version = 1;
    r.id = stamp;
    r.phase = "running";
  }
  const [lead, a, b] = r.agents;
  if (
    action !== "cancel" &&
    r.agents.some((agent) => !members.some((m) => m.id === agent))
  )
    return s;
  const name = (agent: string) => members.find((m) => m.id === agent)?.name;
  // Bind replies to this round only. Two rounds can share the same labels
  // and version numbers, even when the channel changes coordinator.
  const start = s.msgs[id].findIndex((m) => m.id === r.id + "-0");
  const versions = start < 0 ? [] : s.msgs[id].slice(start).reverse();
  const replyTargets: Record<string, string> = {
    Diagnóstico: "Coordenação",
    Fontes: "Coordenação",
    Delegação: launch ? "Diagnóstico" : "Fontes",
    Impacto: "Diagnóstico",
    Redação: "Fontes",
    Divergência: launch ? "Impacto" : "Redação",
    Bloqueio: "Divergência",
    "Decisão editorial": "Divergência",
    "Nova tentativa": "Bloqueio",
    Reescrita: "Decisão editorial",
    Síntese: launch ? "Nova tentativa" : "Reescrita",
  };
  function say(
    authorId: string,
    text: string,
    workLabel?: string,
    artifact?: BotDialogMessage["artifact"],
  ) {
    const target = workLabel && replyTargets[workLabel];
    const quoted = target
      ? ([...rows].reverse().find((m) => m.workLabel === target) ??
        versions.find((m) => m.workLabel === target))
      : workLabel &&
          ["Coordenação", "Revisão", "Reabertura"].includes(workLabel)
        ? rows.at(-1)
        : undefined;
    rows.push({
      authorId,
      ...(quoted ? { replyTo: quoted.id } : {}),
      text,
      workLabel,
      artifact,
      time,
      id: stamp + "-" + rows.length,
    });
  }
  const scenario = roundCase(launch, r.caseIndex);
  const title =
    scenario?.title ??
    (launch ? "Decisão de lançamento" : "Antes que a maré suba");
  const proposed = versions.find(
    (m) => m.artifact?.title === title + " · v" + r.version,
  );
  const review = () => {
    r.phase = "review";
    const text = scenario
      ? scenario.body
      : launch
        ? "Adiar a versão 2.4. A entrada sem rede e a restauração de sessão precisam passar no Android 14 antes da liberação."
        : "Às 6h40, na maré baixa, quatro famílias saíram de barco.";
    say(
      lead,
      scenario
        ? scenario.summary
        : launch
          ? "Eu adiaria. Deixei no aviso o que falta para liberar a 2.4."
          : "Conferi com o diário. A abertura ficou só com o que vimos.",
      "Síntese",
      {
        title: title + " · v" + r.version,
        body: text,
      },
    );
  };
  if (action === "start") {
    say(
      "user",
      scenario
        ? scenario.request
        : saved.id
          ? launch
            ? "Vamos conferir de novo o risco de instalar a 2.4 em campo?"
            : "Vamos tentar outra abertura com a saída dos barcos? Mantenham as famílias anônimas."
          : launch
            ? "Dá para liberar a 2.4 hoje? Quero entender o risco antes de avisar a equipe."
            : "Vamos abrir com os barcos. Como contar a cena sem identificar as famílias?",
    );
    if (request) {
      rows[0].text = request.text;
      rows[0].mentionId = lead;
      rows[0].replyTo = request.replyTo;
    }
    const firstRequest = scenario
      ? "@" + name(a) + ", " + scenario.first
      : launch
        ? `@${name(a)}, as falhas têm a mesma causa?`
        : `@${name(a)}, o que as famílias autorizaram?`;
    const secondRequest = scenario
      ? "@" + name(b) + ", " + scenario.second
      : launch
        ? `@${name(b)}, quem corre risco em campo?`
        : `@${name(b)}, como você abriria essa cena?`;
    say(
      lead,
      r.policy.parallel ? firstRequest + " " + secondRequest : firstRequest,
      "Coordenação",
    );
  } else if (action === "tick" && r.phase === "running") {
    r.step++;
    if (r.step === 1) {
      say(
        a,
        scenario
          ? scenario.finding
          : launch
            ? "Sem os logs, não dá para saber. O relatório só mostra onde cada teste parou."
            : "As duas famílias que deram entrevista pediram anonimato. A contagem das quatro está no diário.",
        launch ? "Diagnóstico" : "Fontes",
      );
      if (!r.policy.parallel)
        say(
          lead,
          "@" +
            name(b) +
            (scenario
              ? ", " + scenario.handover
              : launch
                ? ", como isso afeta quem já saiu para o campo?"
                : ", vamos ficar com o diário. Que frase você usaria?"),
          "Delegação",
        );
    } else if (r.step === 2) {
      say(
        b,
        scenario
          ? scenario.draft
          : launch
            ? "Sem sinal, a equipe pode ficar presa na tela de entrada. Será que a sessão expira?"
            : "“Às 6h40, quatro famílias saíram de barco.” Eu incluiria o nome do cais.",
        launch ? "Impacto" : "Redação",
      );
    } else if (r.step === 3) {
      say(
        a,
        scenario
          ? "@" + name(b) + ", " + scenario.objection
          : launch
            ? `@${name(b)}, o teste mostra que a sessão não voltou. Eu evitaria dizer que expirou.`
            : `@${name(b)}, quem conhece o cais pode reconhecer as famílias. Dá para tirar o local?`,
        "Divergência",
      );
      say(
        lead,
        scenario
          ? scenario.decision
          : launch
            ? "Certo, o aviso fica só com o risco de acesso. Repetimos os dois testes?"
            : "E se a gente situar a cena pela maré baixa?",
        launch ? "Bloqueio" : "Decisão editorial",
      );
      r.phase = "blocked";
    } else review();
  } else if (action === "resolve" && r.phase === "blocked") {
    say(
      "user",
      scenario
        ? scenario.resolve
        : launch
          ? "Repitam os testes."
          : "Retirem o local da abertura.",
    );
    say(
      launch ? a : b,
      scenario
        ? scenario.result
        : launch
          ? "Repeti no Android 14. A entrada ainda trava sem rede e o app não recupera a sessão salva."
          : "Troquei o local pela maré baixa, logo depois da hora.",
      launch ? "Nova tentativa" : "Reescrita",
    );
    r.phase = "running";
  } else if (action === "revise" && r.phase === "review") {
    r.version++;
    const alternatives = launch
      ? [
          [
            "Deixem explícito quem deve ser avisado.",
            "Equipe de campo, adiem a instalação da versão 2.4 até que os dois testes do Android 14 passem.",
          ],
          [
            "Incluam os testes que faltam.",
            "Equipe de campo, aguardem para instalar a versão 2.4. A entrada sem rede e a restauração da sessão ainda falham no Android 14.",
          ],
          [
            "Comecem pelo risco em campo.",
            "Sem rede, a equipe pode perder o acesso. A instalação da versão 2.4 deve aguardar a correção e a validação dos dois testes.",
          ],
        ]
      : [
          [
            "Façam uma versão mais curta.",
            "Quatro famílias partiram às 6h40, na maré baixa.",
          ],
          [
            "Abram com o horário e incluam o barco.",
            "Às 6h40, quatro famílias saíram de barco.",
          ],
          [
            "Comecem pela maré, sem identificar o local.",
            "Na maré baixa, quatro famílias partiram de barco às 6h40.",
          ],
        ];
    const shorter = r.version % 2 === 0;
    const [request, body] = scenario
      ? shorter
        ? [scenario.revision, scenario.revised]
        : ["Recuperem a primeira redação.", scenario.body]
      : alternatives[(r.version - 2) % alternatives.length];
    say("user", request);
    const descriptions = launch
      ? [
          "Enderecei o aviso à equipe de campo.",
          "Nomeei as duas falhas no Android 14.",
          "Coloquei o risco de acesso em primeiro lugar.",
        ]
      : [
          "Encurtei a frase. Agora ela começa pelas quatro famílias.",
          "Recuperei o detalhe do barco sem identificar o cais.",
          "A abertura agora começa pela maré.",
        ];
    say(
      b,
      scenario
        ? shorter
          ? scenario.change
          : "Voltei à primeira redação para comparar."
        : descriptions[(r.version - 2) % descriptions.length],
      "Revisão",
      {
        title: title + " · v" + r.version,
        body,
      },
    );
  } else if (action === "approve" && r.phase === "review") {
    const item = proposed;
    if (!item?.artifact) return s;
    const text = (s.edits[item.id] ?? item.artifact.body).trim();
    if (!text) return s;
    r.approved = text;
    r.approvedId = item.id;
    say("user", "Aprovo a versão " + r.version + ".");
    say(
      lead,
      scenario
        ? scenario.done
        : launch
          ? "Aviso aprovado. A instalação segue bloqueada até os dois testes passarem."
          : "Guardei a abertura aprovada com a matéria de sexta.",
      "Entrega",
    );
    r.phase = "done";
  } else if (action === "pause" && r.phase === "running") {
    r.phase = "paused";
    say("user", "Pausem o trabalho por aqui.");
  } else if (action === "resume" && r.phase === "paused") {
    r.phase = "running";
    say("user", "Retomem do último ponto.");
  } else if (action === "reopen" && r.phase === "done" && r.approved) {
    r.phase = "review";
    r.version++;
    say(
      "user",
      "Reabri a proposta para revisão. A aprovação anterior fica no histórico.",
    );
    say(lead, "Separei uma cópia. O que você quer mudar?", "Reabertura", {
      title: title + " · v" + r.version,
      body: r.approved,
    });
    r.approved = undefined;
    r.approvedId = undefined;
  } else if (action === "reopen" && r.phase === "cancelled" && r.beforeCancel) {
    r.phase = r.beforeCancel === "running" ? "paused" : r.beforeCancel;
    r.beforeCancel = undefined;
    say(
      "user",
      r.phase === "paused"
        ? "Recuperei a rodada em pausa."
        : "Recuperei a decisão pendente.",
    );
  } else if (action === "cancel" && !finished(r.phase)) {
    r.beforeCancel = r.phase;
    r.phase = "cancelled";
    say("user", "Vamos encerrar por aqui.");
  } else return s;
  const last = rows.at(-1)!;
  r.lastId = last.id;
  const notice = ["done", "review", "blocked"].includes(r.phase);
  return {
    ...s,
    rounds: { ...s.rounds, [id]: r },
    ...(action === "start"
      ? { id: lead, recipients: { ...s.recipients, [id]: lead } }
      : {}),
    msgs: {
      ...s.msgs,
      [id]: [
        ...s.msgs[id].map((m) =>
          m.id === r.approvedId && m.artifact && r.approved
            ? {
                ...m,
                artifact: { ...m.artifact, body: r.approved, approved: true },
              }
            : m,
        ),
        ...rows,
      ],
    },
    order: [id, ...s.order.filter((x) => x !== id)],
    notices: notice
      ? [
          {
            id: id + "/" + last.id,
            kind: "update" as const,
            botId: last.authorId,
            title: last.workLabel ?? title,
            time,
            detail: last.text,
          },
          ...s.notices.map((n) =>
            n.id === id + "/" + saved.lastId ? { ...n, read: true } : n,
          ),
        ]
      : s.notices,
    tasks: [
      {
        id: id + "/" + last.id,
        botId: lead,
        title,
        detail: last.text,
        channelManaged: true,
        artifact: r.approved
          ? { title: title + " · v" + r.version, body: r.approved }
          : (last.artifact ??
            (r.phase === "review" ? proposed?.artifact : undefined)),
        time,
        status:
          r.phase === "running" || r.phase === "idle"
            ? "active"
            : r.phase === "blocked"
              ? "blocked"
              : r.phase,
      },
      ...s.tasks.filter(
        (t) => action === "start" || t.id !== id + "/" + saved.lastId,
      ),
    ],
  };
}
// Apply keystrokes locally and mirror only edits to the same proposal in the paired preview.
const previewOrigin = crypto.getRandomValues(new Uint32Array(4)).join("-");
function editVersion(
  s: TeamState,
  thread: string,
  rowId: string,
  content: string,
): TeamState {
  const row = s.msgs[thread]?.find((m) => m.id === rowId);
  if (!row?.artifact || row.artifact.approved || s.edits[rowId] === content)
    return s;
  return {
    ...s,
    edits: { ...s.edits, [rowId]: content },
    tasks: s.tasks.map((t) =>
      t.id === thread + "/" + s.rounds[thread]?.lastId &&
      t.artifact?.title === row.artifact!.title
        ? { ...t, artifact: { ...t.artifact, body: content } }
        : t,
    ),
  };
}
export function useProposalEdit(set: Props["set"]) {
  const { dispatch } = useTeamLab();
  return (thread: string, rowId: string, content: string, version?: number) => {
    set((prev) => editVersion(prev, thread, rowId, content));
    if (thread === "room" && dispatch && version)
      dispatch({
        editProposal: content,
        origin: previewOrigin,
        version,
        rowId,
      });
  };
}
// Run simulated work at workspace scope so looking at a file or the queue does not halt it.
export function useChannelClock(
  s: TeamState,
  set: Props["set"],
  launch: boolean,
) {
  const { playing, speed, dispatch } = useTeamLab();
  const active = Object.entries(s.rounds).filter(
    ([id, r]) =>
      r.phase === "running" &&
      r.agents.every((a) => eligible(s, id).some((b) => b.id === a)),
  );
  const signature = JSON.stringify(active.map(([id, r]) => [id, r.id, r.step]));
  useEffect(() => {
    if (dispatch) {
      const receive = (e: MessageEvent) => {
        if (
          e.source !== window.parent ||
          e.origin !== location.origin ||
          e.data?.type !== "ck-lab-command"
        )
          return;
        const cmd: LabCommand = e.data.cmd;
        const { time, stamp } = e.data;
        set((prev) => {
          const round = prev.rounds.room ?? initial("rele", launch);
          if (typeof cmd === "object" && "editProposal" in cmd) {
            if (
              cmd.origin === previewOrigin ||
              cmd.version !== round.version ||
              round.phase !== "review"
            )
              return prev;
            return editVersion(prev, "room", cmd.rowId, cmd.editProposal);
          }
          if (typeof cmd === "object")
            return {
              ...prev,
              id: cmd.lead,
              recipients: { ...prev.recipients, room: cmd.lead },
              rounds: { ...prev.rounds, room: { ...round, policy: cmd } },
            };
          return progress(prev, "room", launch, cmd, round, stamp, time);
        });
      };
      window.addEventListener("message", receive);
      return () => window.removeEventListener("message", receive);
    }
    if (!playing) return;
    const timers = active.map(([id, r]) =>
      window.setTimeout(
        () => {
          const stamp = crypto.randomUUID();
          set((prev) =>
            progress(
              prev,
              id,
              launch,
              "tick",
              r,
              stamp,
              sceneTime(prev.msgs[id]),
            ),
          );
        },
        1850 / Math.max(0.1, speed),
      ),
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [signature, launch, set, speed, playing, dispatch]);
}
export function Coordination({
  s,
  set,
  thread,
  launch,
  featured,
  footer,
  children,
}: Props) {
  const trUI = useKitCopy();
  const { activity, playing, dispatch } = useTeamLab();
  const edit = useProposalEdit(set);
  const bots = eligible(s, thread);
  const r = s.rounds[thread] ?? initial(bots[0]?.id ?? "", launch);
  const idle = finished(r.phase);
  const missing = r.agents.some((id) => !bots.some((b) => b.id === id));
  const disabled =
    bots.length < 3
      ? "São necessários três participantes com acesso à fonte."
      : !idle && missing
        ? "Participante indisponível. Restaure o acesso ou cancele."
        : undefined;
  const act = (action: Event) => {
    const stamp = crypto.randomUUID(),
      time = sceneTime(s.msgs[thread]);
    set((prev) => progress(prev, thread, launch, action, r, stamp, time));
  };

  if (!s.shared || (!featured && idle)) return <>{children}</>;
  if (
    r.phase === "idle" ||
    (idle &&
      !footer &&
      r.lastId &&
      s.msgs[thread].some((m) => m.id === r.lastId))
  )
    return <>{children}</>;
  const lead = bots.find((b) => b.id === r.policy.lead);

  const [first, second] = r.agents.slice(1);
  const member = (id: string) =>
    bots.find((b) => b.id === id)?.name ?? "Equipe";
  const active = r.step === 0 ? first : r.step === 1 ? second : r.policy.lead;
  const scenario = roundCase(launch, r.caseIndex);
  const tracks = [first, second].filter(Boolean).map((botId, i) => ({
    botId,
    task: scenario
      ? scenario.tasks[i]
      : (launch
          ? ["Testes Android", "Impacto em campo"]
          : ["Consentimento", "Abertura"])[i],
    status:
      r.step > i
        ? ("done" as const)
        : i === 1 && !r.policy.parallel && r.step === 0
          ? ("waiting" as const)
          : r.phase === "paused"
            ? ("paused" as const)
            : ("active" as const),
  }));
  const rows = s.msgs[thread] ?? [];
  const start = rows.findIndex((m) => m.id === r.id + "-0");
  const title =
    scenario?.title ??
    (launch ? "Decisão de lançamento" : "Antes que a maré suba");
  const version = (n: number) =>
    rows
      .slice(Math.max(0, start))
      .reverse()
      .find((m) => m.artifact?.title === title + " · v" + n);
  const latest = r.phase === "review" ? version(r.version) : undefined;
  const previous = latest && r.version > 1 ? version(r.version - 1) : undefined;
  const revision = (m: BotDialogMessage | undefined, n: number) =>
    m?.artifact
      ? {
          name: "v" + n,
          content: s.edits[m.id] ?? m.artifact.body,
        }
      : undefined;
  const stageLabel: Record<string, string> = {
    Coordenação: r.policy.parallel
      ? "Distribuiu as análises"
      : "Pediu o primeiro parecer",
    Diagnóstico: scenario?.tasks[0] ?? "Conferiu os testes",
    Fontes: scenario?.tasks[0] ?? "Conferiu o consentimento",
    Delegação: scenario
      ? "Pediu uma segunda leitura"
      : launch
        ? "Pediu avaliação de impacto"
        : "Solicitou a abertura",
    Impacto: scenario?.tasks[1] ?? "Avaliou o impacto",
    Redação: scenario?.tasks[1] ?? "Propôs a abertura",
    Divergência: scenario
      ? "Apontou uma ressalva"
      : launch
        ? "Contestou a causa"
        : "Apontou risco de identificação",
    Bloqueio: scenario?.title ?? "Pediu uma nova tentativa",
    "Decisão editorial": scenario?.title ?? "Propôs omitir o cais",
    "Nova tentativa": scenario ? "Atualizou a orientação" : "Repetiu os testes",
    Reescrita: scenario ? "Ajustou o texto" : "Retirou o local",
  };
  const events =
    start < 0
      ? []
      : rows
          .slice(start)
          .filter((m) => m.workLabel || m.authorId === "user")
          .map((m) => ({
            botId: m.authorId,
            label: m.workLabel
              ? (stageLabel[m.workLabel] ?? m.workLabel)
              : m.id === r.id + "-0"
                ? "Iniciou o trabalho"
                : m.text === "Pausem o trabalho por aqui."
                  ? "Pausou a equipe"
                  : m.text === "Retomem do último ponto."
                    ? "Retomou o trabalho"
                    : "Enviou uma mensagem",
            time: m.time,
          }));
  const summary = {
    idle: "",
    running:
      r.step === 0 && r.policy.parallel
        ? "Duas análises em paralelo"
        : scenario && r.step < 2
          ? member(active) + " · " + scenario.tasks[r.step]
          : member(active) +
            (r.step === 0
              ? launch
                ? " verifica os testes"
                : " confere as fontes"
              : r.step === 1
                ? launch
                  ? " avalia o impacto"
                  : " prepara a abertura"
                : r.step === 2
                  ? " compara os pareceres"
                  : " prepara a síntese"),
    paused: "Trabalho em pausa",
    blocked: scenario
      ? scenario.title
      : launch
        ? "Android 14 · 18 de 20 passaram"
        : "Preservar o anonimato",
    review:
      (scenario
        ? scenario.title
        : launch
          ? "Aviso para a equipe"
          : "Abertura da matéria") +
      " · v" +
      r.version,
    done: "Aprovada · v" + r.version,
    cancelled: "Cancelada",
  }[r.phase];
  const detail =
    r.phase === "blocked" ? (
      scenario ? (
        scenario.detail
      ) : launch ? (
        "Falharam a entrada sem rede e a restauração de sessão."
      ) : (
        <>
          {trUI("Às 6h40, quatro famílias saíram de barco")}{" "}
          <del>{trUI("do cais de origem")}</del>.
        </>
      )
    ) : r.phase === "review" ? (
      scenario ? (
        r.version % 2 === 0 ? (
          "Aprovar a nova redação?"
        ) : (
          scenario.revision
        )
      ) : r.version > 1 ? (
        "Aprovar a nova redação?"
      ) : launch ? (
        "Incluir no aviso quem será afetado?"
      ) : (
        "Pedir uma versão mais curta ou aprovar esta?"
      )
    ) : undefined;
  return (
    <>
      <BotCoordination
        foldActivity={!dispatch}
        key={thread}
        policy={r.policy}
        showLeader={false}
        bots={bots}
        phase={r.phase}
        canReopen={!!r.beforeCancel || !!r.approved}
        decision={{
          current: revision(latest, r.version),
          previous: revision(previous, r.version - 1),
          deferred: r.deferred,
          onDefer: (deferred) =>
            set((prev) => ({
              ...prev,
              rounds: {
                ...prev.rounds,
                [thread]: { ...prev.rounds[thread], deferred },
              },
            })),
          onEdit: latest
            ? (content) => edit(thread, latest.id, content, r.version)
            : undefined,
        }}
        summary={trUI.label(summary)}
        detail={detail}
        tracks={tracks}
        frozen={!playing}
        activity={activity}
        events={events}
        disabledReason={
          disabled ?? (!lead ? "Selecione outro coordenador" : undefined)
        }
        startLabel="Nova rodada"
        resolveLabel={
          scenario
            ? scenario.action
            : launch
              ? "Repetir testes"
              : "Omitir local"
        }
        onAction={thread === "room" && dispatch ? dispatch : act}
      />
      {trUI.sample((!!s.drafts[thread] || disabled) && children)}
    </>
  );
}
