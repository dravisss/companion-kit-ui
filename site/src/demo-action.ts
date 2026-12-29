import { createContext, useContext, useLayoutEffect } from "react";
type Change = {
  source: string;
  preview: string;
  content?: string;
  commit: () => void;
  undo: () => void;
};
export type Editor = {
  version: string;
  prepare: (alternative: boolean) => Change;
};
export const DemoEditor = createContext<{
  current: Editor | null;
  guided?: boolean;
  shared?: import("./context-sharing").SharedPage;
  publish?: () => void;
} | null>(null);
export function useDemoAction(state: unknown, prepare: Editor["prepare"]) {
  const ref = useContext(DemoEditor);
  useLayoutEffect(() => {
    if (ref) {
      ref.current = { version: JSON.stringify(state), prepare };
      ref.publish?.();
      return () => {
        ref.current = null;
      };
    }
  });
}
