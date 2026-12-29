import {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
import { CompanionLocale, useKitCopy } from "@companion-kit/react";
import { Languages } from "lucide-react";
import "./language.css";
const storageKey = "ck-language";
const Toggle = createContext(() => {});
const pt = {};
let enUS: Readonly<Record<string, string>> | undefined;
async function loadEnglish() {
  if (!enUS) {
    const [{ demoEnglish }, { english }] = await Promise.all([
      import("./demo-english"),
      import("../../packages/react/src/english"),
    ]);
    enUS = { ...demoEnglish, ...english };
  }
}
export async function prepareLanguage() {
  if (preferred()) await loadEnglish();
}
function preferred() {
  const param = new URL(location.href).searchParams.get("lang");
  if (param === "en" || param === "pt" || param === "pt-BR")
    return param === "en";
  try {
    return localStorage.getItem(storageKey) === "en";
  } catch {
    return false;
  }
}
export function SiteLanguage({ children }: { children: ReactNode }) {
  const [en, set] = useState(preferred);
  useLayoutEffect(() => {
    document.documentElement.lang = en ? "en" : "pt-BR";
    const meta = document.querySelector<HTMLMetaElement>(
      'meta[name="description"]',
    );
    if (meta) {
      meta.dataset.pt ??= meta.content;
      meta.content = en
        ? "Explore React interfaces for chat, voice, persistent agents and approvals. Connect your own runtime."
        : meta.dataset.pt;
    }
    const onChange = async () => {
      if (preferred()) await loadEnglish();
      set(preferred());
    };
    window.addEventListener("popstate", onChange);
    return () => window.removeEventListener("popstate", onChange);
  }, [en]);
  async function toggle() {
    if (!en) await loadEnglish();
    const next = en ? "pt-BR" : "en";
    try {
      localStorage.setItem(storageKey, next);
    } catch {}
    const url = new URL(location.href);
    url.searchParams.set("lang", next);
    history.replaceState(history.state, "", url);
    set(!en);
  }
  return (
    <Toggle.Provider value={toggle}>
      <CompanionLocale
        language={en ? "en" : "pt-BR"}
        messages={en && enUS ? enUS : pt}
        examples
      >
        {children}
      </CompanionLocale>
    </Toggle.Provider>
  );
}
export function LanguageSwitch() {
  const change = useContext(Toggle),
    en = useKitCopy().language === "en";
  const label = en ? "Mudar para português" : "Switch to English";
  return (
    <button
      type="button"
      className="ck-language"
      onClick={change}
      lang={en ? "pt-BR" : "en"}
      title={label}
      aria-label={(en ? "PT · " : "EN · ") + label}
    >
      <Languages size={16} aria-hidden />
      {en ? "PT" : "EN"}
    </button>
  );
}
