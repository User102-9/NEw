import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });

  try {
    const cookies = req.headers.cookie || '';
    const match = cookies.match(/session=([^;]+)/);
    if (!match) return res.status(401).json({ error: 'Not logged in' });

    const user = await kv.get(`session:${match[1]}`);
    if (!user) return res.status(401).json({ error: 'Session expired' });

    const { text } = req.body;
    if (!text || text.trim() === '') return res.status(400).json({ error: 'Empty message' });

    const OWNER_ID = '1547664191228346439';
    const isOwner = user.id === OWNER_ID;

    if (!isOwner) {
      const linkRegex = /(https?:\/\/[^\s]+)|(www\.[^\s]+)|(\.com|\.net|\.org|\.gg|\.io)/gi;
      if (linkRegex.test(text)) return res.status(403).json({ error: 'bot', message: '🚫 Links are not allowed!' });

      const now = Date.now();
      const userKey = `chat_spam:${user.id}`;
      let timestamps = await kv.get(userKey) || [];
      timestamps = timestamps.filter(t => now - t < 10000);
      
      if (timestamps.length >= 5) {
        return res.status(403).json({ error: 'bot', message: '🤖 [AutoMod] Stop spamming! You are muted for 10s.' });
      }
      
      timestamps.push(now);
      await kv.set(userKey, timestamps, { ex: 60 });
    }

    const msgObj = {
      id: Date.now().toString() + Math.random().toString(36).substring(7),
      userId: user.id,
      username: user.username,
      avatarUrl: user.avatar ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png` : `https://cdn.discordapp.com/embed/avatars/${parseInt(user.id) % 5}.png`,
      text: text.substring(0, 500),
      timestamp: Date.now(),
      isOwner
    };

    await kv.lpush('chat:messages', JSON.stringify(msgObj));
    await kv.ltrim('chat:messages', 0, 49);

    res.status(200).json({ success: true, message: msgObj });
  } catch (error) {
    console.error("Chat Send Error:", error);
    res.status(500).json({ error: "Database error" });
  }
}
