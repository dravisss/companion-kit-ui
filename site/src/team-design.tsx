import { type ReactNode } from "react";
import {
  TeamLabContext,
  type Navigation,
  type Activity,
} from "./team-lab-context";
export type Design = {
  navigation: Navigation;
  activity: Activity;
  dialog: "bubbles" | "stream";
  writer: "line" | "full";
};
export const atlas: Design = {
  navigation: "groups",
  activity: "lanes",
  dialog: "bubbles",
  writer: "full",
};
export const deriva: Design = {
  navigation: "recent",
  activity: "presence",
  dialog: "stream",
  writer: "line",
};
const allowed = {
  navigation: ["groups", "recent", "rail", "agents", "attention", "hybrid"],
  activity: ["lanes", "timeline", "presence"],
  dialog: ["bubbles", "stream"],
  writer: ["line", "full"],
};
export function encodeDesign(d: Design) {
  return [d.navigation, d.activity, d.dialog, d.writer].join(".");
}
export function decodeDesign(value: string): Design | undefined {
  const [navigation, activity, dialog, writer, ...extra] = value.split(".");
  const design = { navigation, activity, dialog, writer };
  if (
    extra.length ||
    Object.entries(design).some(
      ([k, v]) => !allowed[k as keyof Design].includes(v),
    )
  )
    return;
  return design as Design;
}
export function TeamStyle({
  children,
  launch,
  code,
}: {
  children: ReactNode;
  launch: boolean;
  code?: string;
}) {
  const d = decodeDesign(code ?? "") ?? (launch ? atlas : deriva);
  return (
    <TeamLabContext.Provider
      value={{
        activity: d.activity,
        navigation: d.navigation,
        preset: !!code,
        speed: 1,
        playing: true,
      }}
    >
      <div data-dialog={d.dialog} data-writer={d.writer}>
        {children}
      </div>
    </TeamLabContext.Provider>
  );
}
