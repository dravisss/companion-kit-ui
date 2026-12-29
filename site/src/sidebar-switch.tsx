import { useKitCopy } from "@companion-kit/react";
import {
  sidebarLayouts,
  type SidebarLayout,
  type SidebarView,
} from "@companion-kit/react";
import {
  Users,
  Hash,
  Inbox,
  History,
  ChartGantt,
  Pin,
  Folder,
  PanelsTopLeft,
  Grid2x2,
  ListChecks,
  ListOrdered,
  Scan,
} from "lucide-react";
export const sidebarViews: Record<string, SidebarView> = {
  bot: "bots",
  project: "projects",
  priority: "priorities",
  history: "history",
};
const icons = {
  team: Users,
  channels: Hash,
  inbox: Inbox,
  periods: History,
  timeline: ChartGantt,
  favorites: Pin,
  folders: Folder,
  portfolio: PanelsTopLeft,
  matrix: Grid2x2,
  stages: ListChecks,
  queue: ListOrdered,
  focus: Scan,
};
export function SidebarSwitch({
  view,
  value,
  change,
}: {
  view: SidebarView;
  value?: string;
  change: (value: SidebarLayout) => void;
}) {
  const trUI = useKitCopy();
  const list = Object.entries(sidebarLayouts[view]);
  const active = list.find(([v]) => v === value)?.[0] ?? list[0][0];
  return (
    <div role="group" aria-label={trUI("Organização")} className="kit-organize">
      {list.map(([v, label]) => {
        const id = v as SidebarLayout,
          Icon = icons[id];
        return (
          <button
            type="button"
            key={id}
            data-layout={id}
            aria-pressed={active === id}
            onClick={() => change(id)}
          >
            <Icon size={15} />
            {trUI.sample(label)}
          </button>
        );
      })}
    </div>
  );
}
