import { useMemo } from "react";

import { closeRoomPanel } from "@/lib/room-panel";
import { roomThreadSpeakerId, roomThreadWorking } from "@/lib/room-threads";
import { useStore, type Bot, type Group, type Message } from "@/state/store";
import { ConversationsBlock, type ConversationActions } from "../bot-panel/Conversations";
import { sidebarPreviewMessages, lastLine } from "../sidebar-preview";

/** A room's conversations in its panel: the panel's Conversations block, fed the room's own threads and rows. */
export function RoomConversations({ group, members }: { group: Group; members: Bot[] }) {
  const { state, dispatch } = useStore();
  const actions = useMemo((): ConversationActions => ({
    onRename: (task, title) => dispatch({ type: "renameGroupTask", groupId: group.id, threadId: task.threadId, title }),
    onDelete: (task) => dispatch({ type: "deleteGroupTask", groupId: group.id, threadId: task.threadId }),
    onArchive: (task, archivedAt) => dispatch({ type: "archiveGroupTask", groupId: group.id, threadId: task.threadId, archivedAt }),
    onPin: (task, pinned) => dispatch({ type: "pinGroupTask", groupId: group.id, threadId: task.threadId, pinned, title: task.title }),
  }), [group.id, dispatch]);

  const threads = (group.tasks ?? [{ threadId: group.threadId, title: group.name, createdAt: group.createdAt }])
    .map((task) => {
      const speaker = members.find((bot) => bot.id === roomThreadSpeakerId(group, task.threadId));
      return {
        ...task,
        busy: roomThreadWorking(group, task.threadId),
        activity: speaker?.activity === "waiting-on-you" ? "waiting-on-you" as const : undefined,
        waitingForTeammates: speaker?.waitingForTeammates,
        turnStartedAt: speaker?.turnStartedAt ?? undefined,
        queued: Boolean(state.pendingQueued[task.threadId]?.length),
      };
    });

  return (
    <ConversationsBlock
      name={group.name}
      ownerId={group.id}
      currentThreadId={group.threadId}
      tasks={threads}
      openMessages={sidebarPreviewMessages(group)}
      actions={actions}
      preview={(threadId: string, messages: readonly Message[]) => {
        const speaker = members.find((bot) => bot.id === roomThreadSpeakerId(group, threadId)) ?? members[0];
        return speaker ? lastLine(speaker, [...messages], state.instances) : undefined;
      }}
      canCreate={!group.dm}
      onNew={() => dispatch({ type: "newGroupTask", groupId: group.id })}
      onSelect={(threadId) => dispatch({ type: "switchGroupTask", groupId: group.id, threadId })}
      onDismiss={() => {
        closeRoomPanel();
        dispatch({ type: "toggleSettings", open: false });
      }}
      className="mt-0"
    />
  );
}
