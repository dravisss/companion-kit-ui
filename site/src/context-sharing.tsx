import {
  useContext,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
} from "react";
import {
  ContextIndicator,
  type ContextMode,
  type ContextUIProps,
} from "@companion-kit/react";
import { DemoEditor } from "./demo-action";
import { initialFocus, focusLabel } from "./hosts";

type Snapshot = { page: string; selection: string; focus: string };
export type SharedPage = Snapshot & { restricted: boolean; mode: ContextMode };
const empty: Snapshot = { page: "", selection: "", focus: "" };

// The host owns the source, the pin and all exclusions. Nothing is persisted.
export function useSharedPage(kind: string) {
  const editor = useContext(DemoEditor)!;
  const [page, setPage] = useState("");
  const [selection, select] = useState("");
  const [mode, setMode] = useState<ContextMode>("live");
  const [pin, setPin] = useState({ data: empty, omitted: [] as string[] });
  const [omit, exclude] = useState<string[]>([]);
  const readingPage = mode === "live" && !omit.includes("page");
  useLayoutEffect(() => {
    if (!readingPage) return;
    const publish = () =>
      setPage(editor.current?.prepare(false).source.slice(0, 2400) || "");
    editor.publish = publish;
    publish();
    return () => {
      editor.publish = undefined;
    };
  }, [editor, readingPage]);
  const current = {
    page,
    selection: selection.slice(0, 700),
    focus: focusLabel(kind, selection),
  };
  const snapshot =
    mode === "paused" ? empty : mode === "pinned" ? pin.data : current;
  const source = omit.includes("page") ? "" : snapshot.page;
  const selected = omit.includes("selection") ? "" : snapshot.selection;
  const focus = selected
    ? snapshot.focus
    : source
      ? omit.includes("selection")
        ? "Página atual"
        : initialFocus[kind]
      : "";
  const restricted = mode !== "live" || omit.length > 0;
  useLayoutEffect(() => {
    editor.shared = {
      page: source,
      selection: selected,
      focus,
      restricted,
      mode,
    };
  }, [editor, source, selected, focus, restricted, mode]);
  const props: ContextUIProps = {
    mode,
    focus,
    items: [
      ...(selected
        ? [{ id: "selection", label: "Seleção", value: selected }]
        : []),
      ...(source ? [{ id: "page", label: "Página", value: source }] : []),
    ],
    onModeChange(next) {
      if (next === "pinned")
        setPin({
          data: { page: source, selection: selected, focus },
          omitted: omit,
        });
      else setPin({ data: empty, omitted: [] });
      setMode(next);
    },
    onRemove(id) {
      exclude((old) => (old.includes(id) ? old : [...old, id]));
    },
    onRestore:
      omit.length > pin.omitted.length ? () => exclude(pin.omitted) : undefined,
  };
  const label =
    mode === "paused"
      ? "Contexto pausado"
      : !focus
        ? "Sem contexto"
        : mode === "pinned"
          ? "Fixado · " + focus
          : focus;
  return {
    props,
    select,
    selection: selected,
    focus: label,
    restricted,
    available: !!focus,
  };
}

const narrow = () => matchMedia("(max-width: 540px)").matches;
function onResize(notify: () => void) {
  const query = matchMedia("(max-width: 540px)");
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}
export function inPanel(mode: string) {
  return ["sidebar", "popover", "floating", "workspace"].includes(mode);
}
export function SharedIndicator({
  sharing,
  compact = false,
  detail = false,
}: {
  sharing: ReturnType<typeof useSharedPage>;
  compact?: boolean;
  detail?: boolean;
}) {
  const small = useSyncExternalStore(onResize, narrow);
  return (
    <div className={compact ? "shared-focus ck-page-focus" : "shared-focus"}>
      <ContextIndicator
        {...sharing.props}
        variant={compact ? "inline" : "chip"}
        inspectorVariant={detail ? "detail" : "list"}
        controlsVariant={detail && !small ? "icons" : "labels"}
      />
    </div>
  );
}
