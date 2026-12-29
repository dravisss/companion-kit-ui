import { useKitCopy } from "@companion-kit/react";
import {
  BotConversationList,
  BotDirectory,
  BotIdentityCard,
  BotRail,
  BotSwitcher,
  type PersistentBot,
} from "@companion-kit/react";
import { FilePenLine } from "lucide-react";
import "./team-people.css";

interface TeamPeopleProps {
  bots: PersistentBot[];
  botId: string;
  onBotChange: (id: string) => void;
  onOpenChat: (id: string) => void;
  onProfile: (id: string) => void;
  previews: Record<string, string>;
  unread: Record<string, number>;
  view: "directory" | "identity" | "switcher" | "rail" | "recent";
  presentation: "full" | "compact" | "focus";
}

export function TeamPeople({
  bots,
  botId,
  onBotChange,
  onOpenChat,
  onProfile,
  previews,
  unread,
  view,
  presentation,
}: TeamPeopleProps) {
  const trUI = useKitCopy();
  const current = bots.find((b) => b.id === botId) ?? bots[0];
  const shared = { bots, botId: current?.id, onBotChange, presentation };
  const showIdentity =
    view === "rail" || view === "switcher" || view === "identity";
  return (
    <div
      className="team-people"
      data-view={view}
      data-presentation={presentation}
    >
      <div className="team-people-body">
        {view === "directory" && (
          <BotDirectory
            {...shared}
            onBotChange={presentation === "compact" ? onProfile : onBotChange}
            onOpenChat={onOpenChat}
          />
        )}
        {view === "recent" && (
          <BotConversationList
            {...shared}
            previews={previews}
            unread={unread}
            onBotChange={onOpenChat}
          />
        )}
        {view === "switcher" && <BotSwitcher {...shared} />}
        {view === "rail" && (
          <BotRail {...shared} previews={previews} unread={unread} />
        )}
        {showIdentity && (current || view === "identity") && (
          <div className="team-person" aria-live="polite">
            <BotIdentityCard
              {...shared}
              presentation={view === "identity" ? presentation : "full"}
              onBotChange={view === "identity" ? onBotChange : undefined}
              onOpenChat={onOpenChat}
            />
            {current && (
              <div className="team-person-actions">
                {previews[current.id] && (
                  <div>
                    <small>
                      {trUI.label(
                        unread[current.id] > 0
                          ? "Mensagem não lida"
                          : "Última conversa",
                      )}
                    </small>
                    <p>{trUI.sample(previews[current.id])}</p>
                  </div>
                )}
                <button
                  type="button"
                  aria-label={trUI.label("Editar perfil de " + current.name)}
                  onClick={() => onProfile(current.id)}
                >
                  <FilePenLine size={15} aria-hidden />
                  {trUI("Editar perfil")}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
