import { query } from "./_generated/server";
import { requireSuperadmin } from "./lib/auth";

export const getStats = query({
  args: {},
  handler: async (ctx) => {
    await requireSuperadmin(ctx);

    const [users, clients, evolutionServers, contacts, conversations, messages] =
      await Promise.all([
        ctx.db.query("users").collect(),
        ctx.db.query("clients").collect(),
        ctx.db.query("evolutionServers").collect(),
        ctx.db.query("contacts").collect(),
        ctx.db.query("conversations").collect(),
        ctx.db.query("messages").collect(),
      ]);

    const activeUsers = users.filter((u) => u.isActive !== false);
    const activeClients = clients.filter((c) => c.isActive);
    const activeServers = evolutionServers.filter((s) => s.isActive);

    // Message stats by time period
    const now = Date.now();
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const startOfDayMs = startOfDay.getTime();

    const startOfWeek = new Date(startOfDay);
    startOfWeek.setDate(startOfDay.getDate() - startOfDay.getDay());
    const startOfWeekMs = startOfWeek.getTime();

    const startOfMonth = new Date(startOfDay.getFullYear(), startOfDay.getMonth(), 1);
    const startOfMonthMs = startOfMonth.getTime();

    const manualMessages = messages.filter((m) => m.type === "MANUAL");

    return {
      userCount: activeUsers.length,
      clientCount: activeClients.length,
      evolutionServerCount: evolutionServers.length,
      activeEvolutionServerCount: activeServers.length,
      contactCount: contacts.length,
      conversationCount: conversations.length,
      messageCount: messages.length,
      messageStats: {
        today: manualMessages.filter((m) => m._creationTime >= startOfDayMs).length,
        thisWeek: manualMessages.filter((m) => m._creationTime >= startOfWeekMs).length,
        thisMonth: manualMessages.filter((m) => m._creationTime >= startOfMonthMs).length,
        total: manualMessages.length,
      },
    };
  },
});
