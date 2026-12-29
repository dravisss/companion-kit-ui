import { createContext, useContext } from "react";
import type { ChannelPolicy, CoordinationAction } from "@companion-kit/react";
export type Activity = "presence" | "lanes" | "timeline";
export type Navigation =
  "groups" | "recent" | "rail" | "agents" | "attention" | "hybrid";
export type LabCommand =
  | CoordinationAction
  | "tick"
  | ChannelPolicy
  | { editProposal: string; version: number; rowId: string; origin: string };
export const TeamLabContext = createContext<{
  activity: Activity;
  navigation: Navigation;
  preset?: boolean;
  speed: number;
  playing: boolean;
  dispatch?: (cmd: LabCommand) => void;
}>({ activity: "lanes", navigation: "groups", speed: 1, playing: true });
export const useTeamLab = () => useContext(TeamLabContext);
