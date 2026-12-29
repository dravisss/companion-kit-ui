"use client";
import { createContext, useContext, useMemo, type ReactNode } from "react";

export type KitMessages = Readonly<Record<string, string>>;
const prefixes = [
  "Selecionar linha",
  "Trecho",
  "Visualizar",
  "Desafixar",
  "Ver mensagem original de",
  "Mencionar",
  "Usar",
  "Opções da seção",
  "Opções de",
  "Ações da mensagem",
  "Responder citando",
  "Mensagem para",
  "Mensagem em",
  "Tarefa atribuída a",
  "Adicionar a",
  "Prévia de",
  "Progresso de",
  "Conteúdo de",
  "Autonomia de",
  "Conversas de",
  "Filtrar por",
  "Ramificar após mensagem",
  "Concluir",
  "Escolher",
  "Favoritar",
  "Mover",
  "Subir",
  "Descer",
  "Editar",
  "Adiantar",
  "Adiar",
  "Retirar",
  "Remover",
  "Fixar",
  "Desfixar",
  "Citar",
  "Canal",
  "Versão",
  "Delegar a",
  "Abrir",
  "Fechar",
  "Ler",
];
function createCopy(
  messages: KitMessages,
  examples: boolean,
  language: string,
) {
  const passthrough = Object.keys(messages).length === 0;
  function translate(source: string): string {
    if (passthrough || !source) return source;
    if (source.length > 1600) return source;
    const key = source.trim().replace(/\s+/g, " ");
    if (!key) return source;
    const value = Object.hasOwn(messages, key) ? messages[key] : undefined;
    if (value) return source.replace(source.trim(), () => value);
    if (/[·\n]/.test(source))
      return source
        .split(/([·\n])/)
        .map((part) => (part === "·" || part === "\n" ? part : translate(part)))
        .join("");
    if (language === "en") {
      const selected = key.match(/^(\d+) de (\d+) (selecionadas|concluídas)$/);
      if (selected) return selected[1] + " of " + selected[2] + " " + translate(selected[3]);
      const time = key.match(/^(\d{1,2})h(\d{2})$/);
      if (time) return time[1] + ":" + time[2];
      const step = key.match(/^(Etapa )?(\d+) de (\d+)(.*)$/);
      if (step)
        return (
          (step[1] ? "Step " : "") +
          step[2] +
          " of " +
          step[3] +
          translate(step[4])
        );
      const count = key.match(
        /^(\d+) (não lidas?|ferramentas?|créditos disponíveis|selecionadas?|concluídas?|em aberto|em andamento|tarefas?|mensagens?|arquivos?|fontes?|resultados?)$/,
      );
      if (count) return count[1] + " " + translate(count[2]);
      const prefix = prefixes.find((item) => key.startsWith(item + " "));
      if (prefix) {
        const rest = key.slice(prefix.length + 1);
        const translated = translate(rest);
        if (["Prévia de", "Responder citando", "Ações da mensagem", "Opções de", "Ver mensagem original de"].includes(prefix) || rest !== translated || !rest.includes(" "))
          return source.replace(source.trim(), () => translate(prefix) + " " + translated);
      }
    }
    return source;
  }
  function label<T>(value: T): T {
    return typeof value === "string" ? (translate(value) as T) : value;
  }
  return Object.assign(translate, {
    label,
    sample: examples ? label : <T,>(value: T) => value,
    language,
  });
}
const empty: KitMessages = {};
const defaults = createCopy(empty, false, "pt-BR");
const CopyContext = createContext(defaults);
/** Scope interface copy to this subtree. Enable examples only for the built-in catalog. */
export function CompanionLocale({
  messages,
  language,
  examples = false,
  children,
}: {
  messages: KitMessages;
  language: string;
  examples?: boolean;
  children: ReactNode;
}) {
  const value = useMemo(
    () => createCopy(messages, examples, language),
    [messages, examples, language],
  );
  return <CopyContext.Provider value={value}>{children}</CopyContext.Provider>;
}
export function useKitCopy() {
  return useContext(CopyContext);
}
