import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

  const cookies = req.headers.cookie || '';
  const match = cookies.match(/session=([^;]+)/);
  if (!match) return res.status(401).json({ error: 'Not logged in' });

  const user = await kv.get(`session:${match[1]}`);
  if (!user) return res.status(401).json({ error: 'Session expired' });

  const { messageId } = req.body;
  const OWNER_ID = '1547664191228346439';
  const isOwner = user.id === OWNER_ID;

  try {
    let messages = await kv.lrange('chat:messages', 0, 49);
    messages = messages.map(m => typeof m === 'string' ? JSON.parse(m) : m);

    const targetMsg = messages.find(m => m.id === messageId);
    if (!targetMsg) return res.status(404).json({ error: 'Message not found' });

    // Security: Only Owner or the sender can delete
    if (!isOwner && targetMsg.userId !== user.id) {
      return res.status(403).json({ error: 'You can only delete your own messages.' });
    }

    const newMessages = messages.filter(m => m.id !== messageId);

    await kv.del('chat:messages');
    for (let i = newMessages.length - 1; i >= 0; i--) {
      await kv.lpush('chat:messages', JSON.stringify(newMessages[i]));
    }

    res.status(200).json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Database error' });
  }
}
