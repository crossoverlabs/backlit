import { blocks, defineResource, fields, linkTo } from "@backlit/sdk";

import { agentChat } from "../agents/agent_chat.ts";
import { currentUser } from "../agents/current_user.ts";
import { listConversations } from "../agents/support.ts";

/**
 * The stored conversations with the support agent. The rows come from
 * Mastra's memory, not from a data file: each row is one thread of the
 * current user. The chat itself is a block, reached through a normal view
 * address, so a link in this table opens it the way a link opens a customer.
 */
const conversations = defineResource("conversations", [
  fields.text("id", { label: "ID" }),
  fields.text("title", { label: "Title" }),
  fields.date("updatedAt", {
    label: "Last message",
    displayVariant: "datetime",
  }),
]);

/**
 * One stored conversation. The thread id is the address param, so a link
 * from the list carries it, and the block asks the chat route for that
 * thread's messages.
 */
export const conversationChat = conversations.view(
  "chat",
  ["threadId"]).use((ctx, view) => {
    view.setTitle("Conversation");
    return agentChat("support", ctx.paramValues.threadId);
  });

/**
 * A conversation that does not exist yet. The block mints the thread id when
 * the first message is sent and moves to the stored address.
 */
conversations.view("new").use((_, view) => {
  view
    .setTitle("New conversation")
    .setDescription("Ask the support assistant.");
  return agentChat("support");
});

conversations.view("list").use(async (_, view) => {
  const user = currentUser.getStore();
  view
    .setTitle("Conversations")
    .setDescription(`What ${user?.name ?? "nobody"} asked so far.`);

  const threads = user === undefined ? [] : await listConversations(user);
  const rows = threads.map((thread) => ({
    id: thread.id,
    title: thread.title ?? "Untitled",
    updatedAt: thread.updatedAt.toISOString(),
  }));

  return blocks
    .panel([
      blocks.table(rows).setFields([
        conversations.get("title").configure({
          link: linkTo(
            () => conversationChat,
            (record: { id: string }) => [record.id],
          ),
        }),
        conversations.get("updatedAt"),
      ]),
    ])
    .setTitle("All conversations")
    .setDescription(`${rows.length} in total`);
});

export default conversations;
