import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  const action = req.query.action;
  const cookies = req.headers.cookie || '';
  const match = cookies.match(/session=([^;]+)/);
  if (!match) return res.status(401).json({ error: 'Not logged in' });
  const user = await kv.get(`session:${match[1]}`);
  if (!user) return res.status(401).json({ error: 'Session expired' });

  if (action === 'messages') {
    let messages = await kv.lrange('chat:messages', 0, 49);
    messages = messages.map(m => typeof m === 'string' ? JSON.parse(m) : m).reverse();
    return res.status(200).json(messages);
  }

  if (action === 'send') {
    const { text } = req.body;
    if (!text || text.trim() === '') return res.status(400).json({ error: 'Empty message' });
    const isOwner = user.id === '1547664191228346439';
    if (!isOwner) {
      if (/(https?:\/\/[^\s]+)|(www\.[^\s]+)|(\.com|\.net|\.org|\.gg|\.io)/gi.test(text)) return res.status(403).json({ error: 'bot', message: '🚫 Links are not allowed!' });
      const now = Date.now();
      const userKey = `chat_spam:${user.id}`;
      let timestamps = await kv.get(userKey) || [];
      timestamps = timestamps.filter(t => now - t < 10000);
      if (timestamps.length >= 5) return res.status(403).json({ error: 'bot', message: '🤖 [AutoMod] Stop spamming!' });
      timestamps.push(now);
      await kv.set(userKey, timestamps, { ex: 60 });
    }
    const msgObj = {
      id: Date.now().toString() + Math.random().toString(36).substring(7),
      userId: user.id, username: user.username,
      avatarUrl: user.avatar ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png` : `https://cdn.discordapp.com/embed/avatars/${parseInt(user.id) % 5}.png`,
      text: text.substring(0, 500), timestamp: Date.now(), isOwner
    };
    await kv.lpush('chat:messages', JSON.stringify(msgObj));
    await kv.ltrim('chat:messages', 0, 49);
    return res.status(200).json({ success: true, message: msgObj });
  }

  if (action === 'delete') {
    const { messageId } = req.body;
    const isOwner = user.id === '1547664191228346439';
    try {
      let messages = await kv.lrange('chat:messages', 0, 49);
      messages = messages.map(m => typeof m === 'string' ? JSON.parse(m) : m);
      const targetMsg = messages.find(m => m.id === messageId);
      if (!targetMsg) return res.status(404).json({ error: 'Not found' });
      if (!isOwner && targetMsg.userId !== user.id) return res.status(403).json({ error: 'Unauthorized' });
      const newMessages = messages.filter(m => m.id !== messageId);
      await kv.del('chat:messages');
      for (let i = newMessages.length - 1; i >= 0; i--) await kv.lpush('chat:messages', JSON.stringify(newMessages[i]));
      return res.status(200).json({ success: true });
    } catch (e) { return res.status(500).json({ error: 'Database error' }); }
  }

  res.status(400).json({ error: 'Invalid action' });
}
