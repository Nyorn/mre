// Find the chat id for lead notifications. Token is read from the environment, never typed into code or chat.
//   1) write anything to your bot in Telegram (or add it to the managers' group and post there)
//   2) PowerShell:  $env:TG_BOT_TOKEN = (Read-Host 'token' -AsSecureString | ConvertFrom-SecureString -AsPlainText); node tools/tg_chat_id.mjs
const token = process.env.TG_BOT_TOKEN;
if (!token) throw new Error('set TG_BOT_TOKEN in the environment first');
const r = await fetch(`https://api.telegram.org/bot${token}/getUpdates`).then((r) => r.json());
const seen = new Map();
for (const u of r.result ?? []) {
	const c = (u.message ?? u.channel_post ?? u.my_chat_member)?.chat;
	if (c) seen.set(c.id, c.title || [c.first_name, c.last_name].filter(Boolean).join(' ') || c.username);
}
if (!seen.size) console.log('No messages yet: write to the bot first, then run again.');
for (const [id, name] of seen) console.log(`${id}\t${name}`);
