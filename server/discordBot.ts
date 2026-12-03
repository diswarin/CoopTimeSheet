import {
  Client,
  Events,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
} from 'discord.js';
import type { ServerDatabase } from './db';
import { saveServerDb } from './db';
import {
  processChannelCommand,
  pushStudentToSheetsFromServer,
} from './handlers';
import { notifyDiscord } from './discordNotify';
import { lineRecipients, pushLine } from './lineNotify';

export function buildDiscordSlashCommands() {
  return [
    new SlashCommandBuilder()
      .setName('link')
      .setDescription('ผูกบัญชี Discord กับรหัสนักศึกษา')
      .addStringOption((opt) =>
        opt
          .setName('student_code')
          .setDescription('รหัสนักศึกษา เช่น 65011024')
          .setRequired(true)
      ),
    new SlashCommandBuilder()
      .setName('checkin')
      .setDescription('ลงเวลาเข้างานฝึกงานทันที'),
    new SlashCommandBuilder()
      .setName('checkout')
      .setDescription('ลงเวลาออกงานฝึกงานและบันทึกรายละเอียดงาน')
      .addStringOption((opt) =>
        opt
          .setName('activities')
          .setDescription('รายละเอียดงานที่ปฏิบัติวันนี้')
          .setRequired(true)
      )
      .addNumberOption((opt) =>
        opt
          .setName('lunch')
          .setDescription('เวลาพักเที่ยง (ชั่วโมง เช่น 1 หรือ 0.5)')
          .setRequired(false)
      ),
    new SlashCommandBuilder()
      .setName('log')
      .setDescription('บันทึกเวลาฝึกงานแบบกำหนดเวลาเข้า-ออกเอง')
      .addStringOption((opt) =>
        opt
          .setName('time_range')
          .setDescription('ช่วงเวลา เช่น 08:30-17:30')
          .setRequired(true)
      )
      .addStringOption((opt) =>
        opt
          .setName('activities')
          .setDescription('รายละเอียดงานที่ปฏิบัติ')
          .setRequired(true)
      )
      .addNumberOption((opt) =>
        opt
          .setName('lunch')
          .setDescription('เวลาพักเที่ยง (ชั่วโมง)')
          .setRequired(false)
      ),
    new SlashCommandBuilder()
      .setName('status')
      .setDescription('ดูสรุปชั่วโมงฝึกงานสะสมและความคืบหน้า'),
  ].map((cmd) => cmd.toJSON());
}

export async function startDiscordGatewayBot(
  getDb: () => ServerDatabase,
  setDb: (next: ServerDatabase) => void
): Promise<{ enabled: boolean; tag?: string }> {
  const token = process.env.DISCORD_BOT_TOKEN;
  const clientId = process.env.DISCORD_CLIENT_ID;
  const guildId = process.env.DISCORD_GUILD_ID;

  if (!token) {
    return { enabled: false };
  }

  // Register slash commands if client ID is provided
  if (clientId) {
    try {
      const rest = new REST({ version: '10' }).setToken(token);
      const body = buildDiscordSlashCommands();
      if (guildId) {
        await rest.put(Routes.applicationGuildCommands(clientId, guildId), {
          body,
        });
      } else {
        await rest.put(Routes.applicationCommands(clientId), { body });
      }
      console.log('[Discord] Registered slash commands successfully.');
    } catch (err) {
      console.warn('[Discord] Failed to register slash commands:', err);
    }
  }

  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.DirectMessages,
    ],
  });

  client.on(Events.InteractionCreate, async (interaction) => {
    if (!interaction.isChatInputCommand()) return;

    let commandText = '';
    if (interaction.commandName === 'link') {
      const code = interaction.options.getString('student_code', true);
      commandText = `ผูกบัญชี ${code}`;
    } else if (interaction.commandName === 'checkin') {
      commandText = 'เข้างาน';
    } else if (interaction.commandName === 'checkout') {
      const activities = interaction.options.getString('activities', true);
      const lunch = interaction.options.getNumber('lunch');
      commandText =
        lunch !== null ? `ออกงาน ${lunch} ${activities}` : `ออกงาน ${activities}`;
    } else if (interaction.commandName === 'log') {
      const range = interaction.options.getString('time_range', true);
      const activities = interaction.options.getString('activities', true);
      const lunch = interaction.options.getNumber('lunch');
      commandText =
        lunch !== null
          ? `ลงเวลา ${range} ${lunch} ${activities}`
          : `ลงเวลา ${range} ${activities}`;
    } else if (interaction.commandName === 'status') {
      commandText = 'สรุป';
    }

    const db = getDb();
    const result = processChannelCommand(db, {
      channel: 'discord',
      platformUserId: interaction.user.id,
      rawText: commandText,
    });

    if (result.mutated) {
      saveServerDb(db);
      setDb(db);
      if (result.studentId) {
        void pushStudentToSheetsFromServer(db, result.studentId);
      }
      void notifyDiscord(result.replyText);
      void pushLine(
        lineRecipients({
          students: db.students,
          accounts: db.accounts,
          mentorLineIds: db.mentorLineIds,
          studentId: result.studentId,
        }),
        result.replyText
      );
    }

    await interaction.reply({ content: result.replyText, ephemeral: true });
  });

  await client.login(token);
  console.log(`[Discord] Logged in as ${client.user?.tag}`);
  return { enabled: true, tag: client.user?.tag };
}
