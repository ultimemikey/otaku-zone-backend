import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
const tables = ['AuditLog','Block','Conversation','ConversationParticipant','Friendship','Guild','GuildChannel','GuildInvite','GuildMember','GuildMessage','Message','MessageReaction','Notification','Report','Session','Status','StatusReaction','StatusView','User','UserSetting'];
const schemas = ['public','01a2ba34-7915-7d27-9dfd-cc33a7016af8_public'];
for (const s of schemas) for (const t of tables) { try { await p.$executeRawUnsafe(`DROP TABLE IF EXISTS "${s}"."${t}"`); } catch {} }
console.log('prep done');
await p.$disconnect();
