import assert from "node:assert/strict";
import { test } from "node:test";
import { manageTeam, cannotRemove } from "../site/src/team-admin";
import type { TeamState } from "../site/src/team-demo";
function workspace() {
  return {
    id: "a",
    channel: "room",
    shared: false,
    order: ["a", "room", "b"],
    bots: ["a", "b"].map((id) => ({
      id,
      name: "Bot " + id,
      memory: ["lembrança"],
      skills: ["leitura"],
      autonomy: "auto",
    })),
    organization: {
      pinned: ["a"],
      groups: [{ id: "g", name: "Equipe", botIds: ["a", "room"] }],
    },
    customChannels: [
      {
        id: "room",
        name: "lancamento",
        description: "",
        memberIds: ["a", "b"],
      },
    ],
    vault: [],
    msgs: {
      a: [{ id: "m", text: "Privado", authorId: "a" }],
      b: [],
      room: [{ id: "s", text: "Público", authorId: "a" }],
    },
    tasks: [
      {
        id: "room/shared",
        botId: "a",
        status: "active",
        detail: "Conferir a entrega",
      },
    ],
    notices: [],
    routines: [{ id: "rotina", botId: "a" }],
    connections: { a: true },
    drafts: { a: "Não compartilhar" },
    askSource: {},
    deliveries: {},
    edits: { m: "Cópia privada" },
    read: {},
    recipients: { room: "a" },
  } as unknown as TeamState;
}
function ok(value: TeamState | string) {
  assert.notEqual(typeof value, "string", String(value));
  return value as TeamState;
}
test("Duplicar não herda acesso, autonomia, conversa, memórias ou rotina", () => {
  const s = workspace();
  const copy = ok(
    manageTeam(s, { id: "a", action: "duplicate" }, { name: "Nova" }),
  );
  assert.equal(copy.connections[copy.id], false);
  assert.deepEqual(copy.msgs[copy.id], []);
  assert.deepEqual(copy.bots.at(-1)?.memory, []);
  assert.equal(copy.bots.at(-1)?.autonomy, "ask");
  assert.equal(copy.routines.length, 1);
  assert.equal(s.bots.length, 2);
});
test("Arquivar transfere em pausa e restaura atalho e seção sem duplicar trabalho", () => {
  const s = ok(manageTeam(workspace(), { id: "a", action: "archive" }, {}));
  assert.equal(s.id, "b");
  assert.equal(s.tasks[0].botId, "b");
  assert.equal(s.tasks[0].status, "paused");
  assert(!s.msgs.a);
  const back = ok(manageTeam(s, { id: "a", action: "archives" }, {}, true));
  assert.equal(back.tasks.length, 1);
  assert(back.routines[0].paused);
  assert.equal(back.msgs.a[0].text, "Privado");
  assert.deepEqual(back.organization.pinned, ["a"]);
  assert(back.organization.groups[0].botIds.includes("a"));
});
test("Excluir arquivado remove dados privados e preserva a conversa do canal", () => {
  const s = ok(manageTeam(workspace(), { id: "a", action: "archive" }, {}));
  const gone = ok(manageTeam(s, { id: "a", action: "delete" }, {}));
  assert.equal(gone.vault.length, 0);
  assert(!gone.drafts.a && !gone.edits.m && !gone.connections.a);
  assert.equal(gone.msgs.room[0].text, "Público");
  assert.match(cannotRemove(gone, "b")!, /participante|último/);
});
test("Não deixar delegação pendente sem responsável nem apagar o destino da missão", () => {
  const s = workspace();
  assert.match(cannotRemove(s, "room")!, /missão/);
  s.msgs.room[0].task = {
    id: "t",
    status: "paused",
    mode: "consult",
    from: "b",
    to: "a",
    text: "Conferir",
  };
  assert.match(cannotRemove(s, "a")!, /delegação/);
  assert.equal(
    typeof manageTeam(
      s,
      { id: "room", action: "edit" },
      { name: "Canal", memberIds: ["b"] },
    ),
    "string",
  );
});
test("Cancelar preserva o histórico sem transferir trabalho na retirada do bot", () => {
  const s = workspace();
  s.tasks[0].status = "cancelled";
  const gone = ok(manageTeam(s, { id: "a", action: "archive" }, {}));
  assert.equal(gone.tasks.length, 0);
  const back = ok(manageTeam(gone, { id: "a", action: "archives" }, {}, true));
  assert.equal(back.tasks[0].status, "cancelled");
  assert.equal(back.tasks[0].botId, "a");
});
